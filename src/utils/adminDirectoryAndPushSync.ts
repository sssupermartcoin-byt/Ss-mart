import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { CustomerAccount, PushSubscriber, RedeemedBill } from '../types';

export interface RemoteCustomerWallet {
  phone: string;
  name?: string;
  points: number;
  status: 'active' | 'blocked';
  updatedAt: string;
}

export interface UnifiedUniqueUserAccount {
  phone: string; // Strictly normalized 10-digit mobile number
  name: string;
  password?: string;
  email?: string;
  address?: string;
  area?: string;
  pincode?: string;
  points: number;
  status: 'active' | 'blocked';
  createdAt: string;
  lastActiveAt: string;
  billCount: number;
  totalSpend: number;
  pushAllowed: boolean;
  pushHasWebPush: boolean;
  sources: Array<'account' | 'wallet' | 'scratch' | 'push'>;
  rawLocalAccount?: CustomerAccount;
  duplicateRecordsMerged: number;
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

export interface EnrichedPushSubscriber extends PushSubscriber {
  hasWebPush?: boolean;
  deviceCount?: number;
  status?: 'active' | 'approved' | 'pending';
}

enum DirOpType {
  GET = 'get',
  LIST = 'list',
  WRITE = 'write',
  DELETE = 'delete'
}

function logDirFirestoreError(error: unknown, operationType: DirOpType, path: string): void {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      isAnonymous: auth.currentUser?.isAnonymous
    },
    operationType,
    path
  };
  console.error('Firestore Directory Error: ', JSON.stringify(errInfo));
}

/**
 * Strictly normalize any phone string to a clean 10-digit Indian mobile number when possible.
 * Returns '' if invalid or empty.
 */
export function normalizePhone10(raw?: string | null): string {
  if (!raw) return '';
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length > 10 && digits.startsWith('91') && digits.length <= 12) {
    return digits.slice(-10);
  }
  if (digits.length > 10) return digits.slice(-10);
  return '';
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  return cleaned || `id-${Date.now()}`;
}

const APPROVED_PHONES_STORAGE_KEY = 'ss_push_approved_phones_v1';

function readApprovedCookie(cleanPhone: string): boolean {
  if (typeof document === 'undefined' || !cleanPhone) return false;
  try {
    return document.cookie.split('; ').some((c) => c === `ss_push_ok_${cleanPhone}=1`);
  } catch {
    return false;
  }
}

function writeApprovedCookie(cleanPhone: string): void {
  if (typeof document === 'undefined' || !cleanPhone) return;
  try {
    const maxAge = 365 * 24 * 60 * 60;
    document.cookie = `ss_push_ok_${cleanPhone}=1; max-age=${maxAge}; path=/; SameSite=Lax`;
  } catch {
    // ignore
  }
}

/**
 * Checks locally (localStorage + cookie) if a specific 10-digit phone number
 * has already allowed push notifications once.
 */
export function isPhonePushApprovedLocally(phone?: string | null): boolean {
  if (typeof window === 'undefined') return false;
  const cleanPhone = normalizePhone10(phone);
  if (!cleanPhone) return false;
  try {
    if (localStorage.getItem(`ss_push_approved_phone_${cleanPhone}`) === 'true') {
      return true;
    }
    const rawList = localStorage.getItem(APPROVED_PHONES_STORAGE_KEY);
    if (rawList) {
      const parsed = JSON.parse(rawList);
      if (Array.isArray(parsed) && parsed.includes(cleanPhone)) {
        return true;
      }
    }
  } catch {
    // ignore
  }
  return readApprovedCookie(cleanPhone);
}

/**
 * Permanently marks a 10-digit phone number as having allowed push notifications
 * on this device so it is never prompted again.
 */
export function markPhonePushApprovedLocally(phone?: string | null): void {
  if (typeof window === 'undefined') return;
  const cleanPhone = normalizePhone10(phone);
  if (!cleanPhone) return;
  try {
    localStorage.setItem(`ss_push_approved_phone_${cleanPhone}`, 'true');
    const rawList = localStorage.getItem(APPROVED_PHONES_STORAGE_KEY);
    const list: string[] = rawList ? JSON.parse(rawList) : [];
    const safeList = Array.isArray(list) ? list : [];
    if (!safeList.includes(cleanPhone)) {
      safeList.push(cleanPhone);
      localStorage.setItem(APPROVED_PHONES_STORAGE_KEY, JSON.stringify(safeList));
    }
  } catch {
    // ignore
  }
  writeApprovedCookie(cleanPhone);
}

/**
 * Cross-device check: returns true if this phone number has already allowed
 * push notifications once (locally, in Firestore push_subscribers, or on server).
 */
export async function hasPhoneAlreadyAllowedPush(phone?: string | null): Promise<boolean> {
  const cleanPhone = normalizePhone10(phone);
  if (!cleanPhone) return false;

  // 1. Instant local check (localStorage + cookie)
  if (isPhonePushApprovedLocally(cleanPhone)) {
    return true;
  }

  // 2. Check Firestore cross-device record (sub-cust-<phone>)
  try {
    const docId = sanitizeId(`sub-cust-${cleanPhone}`);
    const snap = await getDoc(doc(db, 'push_subscribers', docId));
    if (snap.exists()) {
      const data = snap.data() as { permission?: string; status?: string };
      if (
        data &&
        data.permission !== 'denied' &&
        (data.permission === 'granted' || data.status === 'active' || data.status === 'approved')
      ) {
        markPhonePushApprovedLocally(cleanPhone);
        return true;
      }
    }
  } catch (error) {
    logDirFirestoreError(error, DirOpType.GET, `push_subscribers/sub-cust-${cleanPhone}`);
  }

  // 3. Fallback: check server subscriber list
  try {
    const res = await fetch('/api/push-subscribers');
    if (res.ok) {
      const list = await res.json();
      if (Array.isArray(list)) {
        const found = list.some(
          (s: any) =>
            normalizePhone10(s?.phone) === cleanPhone && s?.permission !== 'denied'
        );
        if (found) {
          markPhonePushApprovedLocally(cleanPhone);
          return true;
        }
      }
    }
  } catch {
    // ignore network error
  }

  return false;
}

export async function syncPushSubscriberToFirestore(sub: {
  id?: string;
  phone?: string;
  customerName?: string;
  permission?: 'granted' | 'denied' | 'default';
  status?: 'active' | 'approved' | 'pending';
  source?: string;
  deviceInfo?: string;
  hasWebPush?: boolean;
  deviceCount?: number;
  optedInAt?: string;
  lastActiveAt?: string;
}): Promise<void> {
  try {
    const cleanPhone = normalizePhone10(sub.phone);
    const docId = sanitizeId(
      cleanPhone ? `sub-cust-${cleanPhone}` : sub.id || `sub-dev-${Date.now()}`
    );
    const nowIso = new Date().toISOString();

    const payload: Record<string, any> = {
      id: docId,
      customerName: (sub.customerName || (cleanPhone ? 'SS Member' : 'Web Visitor'))
        .trim()
        .slice(0, 100),
      permission: sub.permission || 'granted',
      status: sub.status || 'active',
      source: String(sub.source || 'customer_auto_on').slice(0, 60),
      deviceInfo: String(sub.deviceInfo || 'Mobile / Web').slice(0, 160),
      hasWebPush: Boolean(sub.hasWebPush),
      deviceCount: Math.max(1, Math.min(100, Math.floor(sub.deviceCount || 1))),
      optedInAt: String(sub.optedInAt || nowIso).slice(0, 40),
      lastActiveAt: String(sub.lastActiveAt || nowIso).slice(0, 40)
    };
    if (cleanPhone && cleanPhone.length >= 10) {
      payload.phone = cleanPhone;
    }

    await setDoc(doc(db, 'push_subscribers', docId), payload, { merge: true });
  } catch (error) {
    logDirFirestoreError(error, DirOpType.WRITE, 'push_subscribers');
  }
}

export async function deletePushSubscriberFromFirestore(idOrPhone: string): Promise<void> {
  try {
    const cleanPhone = normalizePhone10(idOrPhone);
    const docId = sanitizeId(cleanPhone ? `sub-cust-${cleanPhone}` : idOrPhone);
    await deleteDoc(doc(db, 'push_subscribers', docId));
  } catch (error) {
    logDirFirestoreError(error, DirOpType.DELETE, `push_subscribers/${idOrPhone}`);
  }
}

export async function fetchAllPushSubscribersFromFirestore(): Promise<EnrichedPushSubscriber[]> {
  try {
    const snap = await getDocs(query(collection(db, 'push_subscribers'), limit(250)));
    const rows: EnrichedPushSubscriber[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as any;
      rows.push({
        id: data.id || docSnap.id,
        phone: normalizePhone10(data.phone) || undefined,
        customerName: data.customerName || (data.phone ? 'SS Member' : 'Web Visitor'),
        permission: data.permission || 'granted',
        status: data.status || 'active',
        source: data.source || 'customer_auto_on',
        deviceInfo: data.deviceInfo || 'Mobile / Web',
        hasWebPush: Boolean(data.hasWebPush),
        deviceCount: Number(data.deviceCount || 1),
        optedInAt: data.optedInAt || new Date().toISOString(),
        lastActiveAt: data.lastActiveAt || new Date().toISOString(),
        browserPermission: data.permission || 'granted',
        autoApproved: true
      });
    });
    return rows;
  } catch (error) {
    logDirFirestoreError(error, DirOpType.LIST, 'push_subscribers');
    return [];
  }
}

export async function syncPushBroadcastReportToFirestore(
  report: PushBroadcastReport
): Promise<void> {
  try {
    const docId = sanitizeId(report.id || `rep-${Date.now()}`);
    const cleanTargetPhone = normalizePhone10(report.targetPhone);
    const cappedRecipients = (Array.isArray(report.recipients) ? report.recipients : [])
      .slice(0, 200)
      .map((r) => {
        const cleanPhone = normalizePhone10(r.phone);
        return {
          id: String(r.id || '').slice(0, 80),
          ...(cleanPhone ? { phone: cleanPhone } : {}),
          customerName: String(r.customerName || 'User').slice(0, 100),
          ...(r.deviceInfo ? { deviceInfo: String(r.deviceInfo).slice(0, 120) } : {}),
          channel: r.channel === 'web_push' ? 'web_push' : 'in_app_queue',
          status:
            r.status === 'delivered' || r.status === 'failed' ? r.status : 'queued_in_app',
          ...(r.error ? { error: String(r.error).slice(0, 200) } : {}),
          deliveredAt: String(r.deliveredAt || report.sentAt).slice(0, 40)
        };
      });

    const payload: Record<string, any> = {
      id: docId,
      title: String(report.title || 'Push Notification').slice(0, 200),
      message: String(report.message || '').slice(0, 1000),
      type: String(report.type || 'general').slice(0, 40),
      actionUrl: String(report.actionUrl || '/').slice(0, 300),
      targetType: cleanTargetPhone ? 'phone' : 'all',
      sentAt: String(report.sentAt || new Date().toISOString()).slice(0, 40),
      sentBy: String(report.sentBy || 'Admin').slice(0, 100),
      totalAllowed: Math.max(0, Math.floor(Number(report.totalAllowed || 0))),
      targetedCount: Math.max(0, Math.floor(Number(report.targetedCount || 0))),
      deliveredCount: Math.max(0, Math.floor(Number(report.deliveredCount || 0))),
      inAppQueuedCount: Math.max(0, Math.floor(Number(report.inAppQueuedCount || 0))),
      failedCount: Math.max(0, Math.floor(Number(report.failedCount || 0))),
      recipients: cappedRecipients
    };
    if (cleanTargetPhone) {
      payload.targetPhone = cleanTargetPhone;
    }

    await setDoc(doc(db, 'push_broadcast_reports', docId), payload);
  } catch (error) {
    logDirFirestoreError(error, DirOpType.WRITE, 'push_broadcast_reports');
  }
}

export async function fetchPushBroadcastReportsFromFirestore(): Promise<PushBroadcastReport[]> {
  try {
    const snap = await getDocs(query(collection(db, 'push_broadcast_reports'), limit(100)));
    const rows: PushBroadcastReport[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as PushBroadcastReport;
      rows.push({
        ...data,
        id: data.id || docSnap.id,
        recipients: Array.isArray(data.recipients) ? data.recipients : []
      });
    });
    return rows.sort(
      (a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()
    );
  } catch (error) {
    logDirFirestoreError(error, DirOpType.LIST, 'push_broadcast_reports');
    return [];
  }
}

export async function fetchAllCustomerWalletsFromFirestore(): Promise<RemoteCustomerWallet[]> {
  try {
    const snap = await getDocs(query(collection(db, 'customer_wallets'), limit(250)));
    const rows: RemoteCustomerWallet[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as any;
      const phone = normalizePhone10(data.phone || docSnap.id);
      if (!phone) return;
      rows.push({
        phone,
        name: data.name || undefined,
        points: Number(data.points || 0),
        status: data.status === 'blocked' ? 'blocked' : 'active',
        updatedAt: data.updatedAt || new Date().toISOString()
      });
    });
    return rows;
  } catch (error) {
    logDirFirestoreError(error, DirOpType.LIST, 'customer_wallets');
    return [];
  }
}

/**
 * Strictly deduplicates push subscribers by normalized 10-digit phone number.
 * If the same phone number appears across multiple sources/devices, it returns ONE entry
 * with the richest details (name, hasWebPush = true if any device has Web Push, deviceCount).
 */
export function mergeUniquePushSubscribers(
  lists: EnrichedPushSubscriber[][],
  customerAccounts: CustomerAccount[] = []
): { subscribers: EnrichedPushSubscriber[]; duplicatesMerged: number } {
  const byKey = new Map<string, EnrichedPushSubscriber>();
  let totalSeen = 0;

  const upsert = (raw: EnrichedPushSubscriber) => {
    totalSeen++;
    const cleanPhone = normalizePhone10(raw.phone);
    const key = cleanPhone ? `phone:${cleanPhone}` : `dev:${raw.id}`;
    const existing = byKey.get(key);

    if (!existing) {
      byKey.set(key, {
        ...raw,
        id: cleanPhone ? `sub-cust-${cleanPhone}` : raw.id,
        phone: cleanPhone || undefined,
        customerName:
          raw.customerName && raw.customerName !== 'Web Device'
            ? raw.customerName
            : cleanPhone
              ? 'SS Member'
              : 'Web Visitor',
        hasWebPush: Boolean(raw.hasWebPush),
        deviceCount: Math.max(1, Number(raw.deviceCount || 1))
      });
      return;
    }

    const existingTs = new Date(existing.lastActiveAt || 0).getTime();
    const incomingTs = new Date(raw.lastActiveAt || 0).getTime();
    const isNewer = incomingTs >= existingTs;

    const betterName =
      (raw.customerName && !['Customer', 'SS Member', 'Web Device', 'Web Visitor'].includes(raw.customerName)
        ? raw.customerName
        : '') ||
      (existing.customerName && !['Customer', 'SS Member', 'Web Device', 'Web Visitor'].includes(existing.customerName)
        ? existing.customerName
        : '') ||
      existing.customerName ||
      raw.customerName ||
      (cleanPhone ? 'SS Member' : 'Web Visitor');

    const earliestOptIn =
      new Date(raw.optedInAt || Date.now()).getTime() < new Date(existing.optedInAt || Date.now()).getTime()
        ? raw.optedInAt
        : existing.optedInAt;

    byKey.set(key, {
      ...existing,
      ...(isNewer ? raw : {}),
      id: cleanPhone ? `sub-cust-${cleanPhone}` : existing.id,
      phone: cleanPhone || existing.phone,
      customerName: betterName,
      permission: 'granted',
      status: existing.status === 'approved' || raw.status === 'approved' ? 'approved' : 'active',
      hasWebPush: Boolean(existing.hasWebPush || raw.hasWebPush),
      deviceCount: Math.max(existing.deviceCount || 1, raw.deviceCount || 1),
      optedInAt: earliestOptIn || existing.optedInAt,
      lastActiveAt: isNewer ? raw.lastActiveAt : existing.lastActiveAt,
      deviceInfo: (isNewer ? raw.deviceInfo : existing.deviceInfo) || existing.deviceInfo || 'Mobile / Web'
    });
  };

  lists.forEach((list) => {
    list.forEach((item) => {
      if (item && item.permission !== 'denied') {
        upsert(item);
      }
    });
  });

  // Also ensure any local customer account marked notificationsSubscribed = true is included with their name
  customerAccounts.forEach((acc) => {
    const cleanPhone = normalizePhone10(acc.whatsappNumber);
    if (acc.notificationsSubscribed && cleanPhone) {
      upsert({
        id: `sub-cust-${cleanPhone}`,
        phone: cleanPhone,
        customerName: acc.name || 'SS Member',
        permission: 'granted',
        status: 'active',
        source: 'account_page',
        deviceInfo: 'Mobile Web / App',
        hasWebPush: false,
        deviceCount: 1,
        optedInAt: acc.createdAt || new Date().toISOString(),
        lastActiveAt: acc.lastLoginAt || acc.createdAt || new Date().toISOString(),
        browserPermission: 'granted',
        autoApproved: true
      });
    }
  });

  const merged = Array.from(byKey.values()).sort((a, b) => {
    // Prioritize records with phone numbers, then most recently active
    const aHasPhone = a.phone ? 1 : 0;
    const bHasPhone = b.phone ? 1 : 0;
    if (aHasPhone !== bHasPhone) return bHasPhone - aHasPhone;
    return new Date(b.lastActiveAt || 0).getTime() - new Date(a.lastActiveAt || 0).getTime();
  });

  return {
    subscribers: merged,
    duplicatesMerged: Math.max(0, totalSeen - merged.length)
  };
}

/**
 * Strictly deduplicates all known User Accounts by 10-digit phone number so
 * every phone number appears strictly ONCE in the Admin Panel User Accounts tab.
 */
export function mergeUniqueUserAccounts(params: {
  localAccounts: CustomerAccount[];
  remoteWallets: RemoteCustomerWallet[];
  bills: RedeemedBill[];
  pushSubscribers: EnrichedPushSubscriber[];
}): { users: UnifiedUniqueUserAccount[]; duplicatesMerged: number } {
  const map = new Map<string, UnifiedUniqueUserAccount>();
  let duplicateRecordsMerged = 0;

  const ensureEntry = (
    phone: string,
    seed: Partial<UnifiedUniqueUserAccount>,
    source: 'account' | 'wallet' | 'scratch' | 'push'
  ): UnifiedUniqueUserAccount => {
    const existing = map.get(phone);
    if (!existing) {
      const created: UnifiedUniqueUserAccount = {
        phone,
        name: (seed.name || '').trim() || 'SS Member',
        password: seed.password,
        email: seed.email,
        address: seed.address,
        area: seed.area,
        pincode: seed.pincode,
        points: Number(seed.points || 0),
        status: seed.status || 'active',
        createdAt: seed.createdAt || new Date().toISOString(),
        lastActiveAt: seed.lastActiveAt || seed.createdAt || new Date().toISOString(),
        billCount: 0,
        totalSpend: 0,
        pushAllowed: Boolean(seed.pushAllowed),
        pushHasWebPush: Boolean(seed.pushHasWebPush),
        sources: [source],
        rawLocalAccount: seed.rawLocalAccount,
        duplicateRecordsMerged: 0
      };
      map.set(phone, created);
      return created;
    }

    // Track duplicate record if coming from the same source (e.g., duplicate phone entries in local accounts)
    if (existing.sources.includes(source) && source === 'account') {
      existing.duplicateRecordsMerged += 1;
      duplicateRecordsMerged += 1;
    } else if (!existing.sources.includes(source)) {
      existing.sources.push(source);
    }

    const incomingName = (seed.name || '').trim();
    const isGeneric = (n: string) =>
      !n || ['SS Member', 'Customer', 'Valued Member', 'Valued Customer', 'Member'].includes(n);
    if (!isGeneric(incomingName) && isGeneric(existing.name)) {
      existing.name = incomingName;
    }

    if (seed.password && !existing.password) existing.password = seed.password;
    if (seed.email && !existing.email) existing.email = seed.email;
    if (seed.address && !existing.address) existing.address = seed.address;
    if (seed.area && !existing.area) existing.area = seed.area;
    if (seed.pincode && !existing.pincode) existing.pincode = seed.pincode;
    if (seed.rawLocalAccount && !existing.rawLocalAccount) {
      existing.rawLocalAccount = seed.rawLocalAccount;
    }

    if (typeof seed.points === 'number' && seed.points > existing.points) {
      existing.points = seed.points;
    }
    if (seed.status === 'blocked') existing.status = 'blocked';
    if (seed.pushAllowed) existing.pushAllowed = true;
    if (seed.pushHasWebPush) existing.pushHasWebPush = true;

    if (
      seed.createdAt &&
      new Date(seed.createdAt).getTime() < new Date(existing.createdAt).getTime()
    ) {
      existing.createdAt = seed.createdAt;
    }
    if (
      seed.lastActiveAt &&
      new Date(seed.lastActiveAt).getTime() > new Date(existing.lastActiveAt).getTime()
    ) {
      existing.lastActiveAt = seed.lastActiveAt;
    }

    return existing;
  };

  // 1. Local registered accounts
  params.localAccounts.forEach((acc) => {
    const phone = normalizePhone10(acc.whatsappNumber);
    if (!phone) return;
    ensureEntry(
      phone,
      {
        name: acc.name,
        password: acc.password,
        email: acc.email,
        address: acc.address,
        area: acc.area,
        pincode: acc.pincode,
        points: acc.points || 0,
        status: acc.status,
        createdAt: acc.createdAt,
        lastActiveAt: acc.lastLoginAt || acc.createdAt,
        pushAllowed: Boolean(acc.notificationsSubscribed),
        rawLocalAccount: acc
      },
      'account'
    );
  });

  // 2. Remote Firestore customer_wallets
  params.remoteWallets.forEach((w) => {
    const phone = normalizePhone10(w.phone);
    if (!phone) return;
    ensureEntry(
      phone,
      {
        name: w.name,
        points: w.points,
        status: w.status,
        createdAt: w.updatedAt,
        lastActiveAt: w.updatedAt
      },
      'wallet'
    );
  });

  // 3. Push subscribers with phone numbers
  params.pushSubscribers.forEach((sub) => {
    const phone = normalizePhone10(sub.phone);
    if (!phone) return;
    ensureEntry(
      phone,
      {
        name: sub.customerName,
        createdAt: sub.optedInAt,
        lastActiveAt: sub.lastActiveAt || sub.optedInAt,
        pushAllowed: sub.permission !== 'denied',
        pushHasWebPush: Boolean(sub.hasWebPush)
      },
      'push'
    );
  });

  // 4. Redeemed bills activity (deduplicated per phone)
  params.bills.forEach((bill) => {
    const phone = normalizePhone10(bill.customerPhone);
    if (!phone) return;
    const entry = ensureEntry(
      phone,
      {
        name: bill.customerName,
        createdAt: bill.redeemedAt,
        lastActiveAt: bill.redeemedAt
      },
      'scratch'
    );
    entry.billCount += 1;
    entry.totalSpend += Number(bill.billAmount || 0);
  });

  // Special rule: admin master phone 7299399199 always reflects >= 50000 SS Coins
  const master = map.get('7299399199');
  if (master && master.points < 50000) {
    master.points = 50000;
  }

  const users = Array.from(map.values()).sort(
    (a, b) => new Date(b.lastActiveAt || 0).getTime() - new Date(a.lastActiveAt || 0).getTime()
  );

  return { users, duplicatesMerged: duplicateRecordsMerged };
}

export function exportUniqueUsersToCSV(users: UnifiedUniqueUserAccount[]): void {
  const headers = [
    'Phone Number',
    'Name',
    'SS Coins Balance',
    'Cash Value (Rs)',
    'Push Notification Allowed',
    'Web Push Ready',
    'Bills Scratched',
    'Total Spend (Rs)',
    'Sources',
    'Status',
    'Last Active',
    'Address'
  ];
  const rows = users.map((u) => [
    `+91 ${u.phone}`,
    `"${(u.name || '').replace(/"/g, '""')}"`,
    u.points,
    (((u.points || 0) / 1000) * 100).toFixed(2),
    u.pushAllowed ? 'Yes' : 'No',
    u.pushHasWebPush ? 'Yes' : 'No',
    u.billCount,
    u.totalSpend.toFixed(0),
    `"${u.sources.join(', ')}"`,
    u.status,
    new Date(u.lastActiveAt).toLocaleString('en-IN'),
    `"${[u.address, u.area, u.pincode].filter(Boolean).join(', ').replace(/"/g, '""')}"`
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ss-unique-user-accounts-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportBroadcastReportToCSV(report: PushBroadcastReport): void {
  const headers = [
    'Broadcast Title',
    'Sent At',
    'Recipient Name',
    'Phone Number',
    'Channel',
    'Delivery Status',
    'Error / Note',
    'Device Info'
  ];
  const rows = (report.recipients || []).map((r) => [
    `"${(report.title || '').replace(/"/g, '""')}"`,
    new Date(report.sentAt).toLocaleString('en-IN'),
    `"${(r.customerName || '').replace(/"/g, '""')}"`,
    r.phone ? `+91 ${r.phone}` : 'Web Device (No Phone)',
    r.channel === 'web_push' ? 'Web Push' : 'In-App Queue',
    r.status === 'delivered'
      ? 'Delivered'
      : r.status === 'failed'
        ? 'Failed'
        : 'In-App Sent / Queued',
    `"${(r.error || '').replace(/"/g, '""')}"`,
    `"${(r.deviceInfo || '').replace(/"/g, '""')}"`
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ss-push-report-${report.id}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
