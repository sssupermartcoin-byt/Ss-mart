import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { RedeemedBill } from '../types';
import type { BuildToWinEntry } from './prizeEngine';

export const DEFAULT_STARTING_BILL_NUMBER = 67800;
const DAILY_BILL_CONFIG_STORAGE_KEY = 'ss_daily_starting_bill_config_v1';
const DAILY_BILL_LOGS_STORAGE_KEY = 'ss_daily_starting_bill_logs_v1';
export const DAILY_BILL_CONFIG_EVENT = 'ss_daily_bill_config_updated';

export interface DailyBillConfig {
  startingBillNumber: number;
  dateKey: string; // YYYY-MM-DD (IST)
  updatedAt: string;
  updatedBy?: string;
  note?: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

function logFirestoreError(error: unknown, operationType: OperationType, path: string): void {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

export function getTodayISTDateKey(dateInput: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const parts = formatter.formatToParts(dateInput);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback below
  }
  return dateInput.toISOString().slice(0, 10);
}

export function toISTDateKey(isoOrDate?: string): string {
  if (!isoOrDate) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate.trim())) {
    return isoOrDate.trim();
  }
  const d = new Date(isoOrDate);
  if (isNaN(d.getTime())) return '';
  return getTodayISTDateKey(d);
}

export function getStoredDailyBillConfig(): DailyBillConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(DAILY_BILL_CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DailyBillConfig;
    if (
      parsed &&
      typeof parsed.startingBillNumber === 'number' &&
      parsed.startingBillNumber >= 1
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function getActiveStartingBillNumber(): number {
  const cfg = getStoredDailyBillConfig();
  if (cfg && typeof cfg.startingBillNumber === 'number' && cfg.startingBillNumber >= 1) {
    return Math.floor(cfg.startingBillNumber);
  }
  return DEFAULT_STARTING_BILL_NUMBER;
}

export function getStoredDailyBillLogs(): DailyBillConfig[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DAILY_BILL_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistLocalConfig(config: DailyBillConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DAILY_BILL_CONFIG_STORAGE_KEY, JSON.stringify(config));
    const logs = getStoredDailyBillLogs();
    const idx = logs.findIndex((l) => l.dateKey === config.dateKey);
    if (idx >= 0) {
      logs[idx] = config;
    } else {
      logs.unshift(config);
    }
    logs.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    localStorage.setItem(DAILY_BILL_LOGS_STORAGE_KEY, JSON.stringify(logs.slice(0, 90)));
    window.dispatchEvent(new CustomEvent(DAILY_BILL_CONFIG_EVENT, { detail: config }));
  } catch {
    // ignore storage errors
  }
}

export async function saveDailyStartingBillNumber(params: {
  startingBillNumber: number;
  dateKey?: string;
  updatedBy?: string;
  note?: string;
}): Promise<{ success: boolean; config?: DailyBillConfig; error?: string; syncedToCloud?: boolean }> {
  const cleanNum = Math.floor(Number(params.startingBillNumber));
  if (!Number.isFinite(cleanNum) || cleanNum < 1 || cleanNum > 999999999) {
    return {
      success: false,
      error: 'Please enter a valid starting bill number (1 - 999999999).'
    };
  }

  const dateKey =
    params.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(params.dateKey)
      ? params.dateKey
      : getTodayISTDateKey();

  const payload: DailyBillConfig = {
    startingBillNumber: cleanNum,
    dateKey,
    updatedAt: new Date().toISOString().slice(0, 40)
  };
  if (params.updatedBy && params.updatedBy.trim()) {
    payload.updatedBy = params.updatedBy.trim().slice(0, 100);
  }
  if (params.note && params.note.trim()) {
    payload.note = params.note.trim().slice(0, 200);
  }

  // Persist locally immediately so validation updates instantaneously
  persistLocalConfig(payload);

  let syncedToCloud = false;
  try {
    await Promise.all([
      setDoc(doc(db, 'store_settings', 'daily_bill_config'), payload),
      setDoc(doc(db, 'daily_bill_logs', dateKey), payload)
    ]);
    syncedToCloud = true;
  } catch (error) {
    logFirestoreError(error, OperationType.WRITE, `store_settings/daily_bill_config`);
  }

  return { success: true, config: payload, syncedToCloud };
}

export async function fetchRemoteDailyBillConfig(): Promise<DailyBillConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'store_settings', 'daily_bill_config'));
    if (!snap.exists()) return null;
    const data = snap.data() as DailyBillConfig;
    if (data && typeof data.startingBillNumber === 'number' && data.startingBillNumber >= 1) {
      persistLocalConfig(data);
      return data;
    }
    return null;
  } catch (error) {
    logFirestoreError(error, OperationType.GET, 'store_settings/daily_bill_config');
    return null;
  }
}

export async function fetchDailyBillLogs(): Promise<DailyBillConfig[]> {
  const local = getStoredDailyBillLogs();
  try {
    const snap = await getDocs(collection(db, 'daily_bill_logs'));
    const remote: DailyBillConfig[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as DailyBillConfig;
      if (data && data.dateKey && typeof data.startingBillNumber === 'number') {
        remote.push(data);
      }
    });
    const map = new Map<string, DailyBillConfig>();
    local.forEach((item) => map.set(item.dateKey, item));
    remote.forEach((item) => {
      const prev = map.get(item.dateKey);
      if (!prev || (item.updatedAt && item.updatedAt >= (prev.updatedAt || ''))) {
        map.set(item.dateKey, item);
      }
    });
    const merged = Array.from(map.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    try {
      localStorage.setItem(DAILY_BILL_LOGS_STORAGE_KEY, JSON.stringify(merged.slice(0, 90)));
    } catch {
      // ignore
    }
    return merged;
  } catch (error) {
    logFirestoreError(error, OperationType.LIST, 'daily_bill_logs');
    return local;
  }
}

export function initDailyBillConfigSync(
  onUpdate?: (config: DailyBillConfig) => void
): () => void {
  try {
    const ref = doc(db, 'store_settings', 'daily_bill_config');
    return onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as DailyBillConfig;
          if (data && typeof data.startingBillNumber === 'number' && data.startingBillNumber >= 1) {
            persistLocalConfig(data);
            if (onUpdate) onUpdate(data);
          }
        }
      },
      (error) => {
        logFirestoreError(error, OperationType.GET, 'store_settings/daily_bill_config');
      }
    );
  } catch {
    return () => {};
  }
}

export async function syncBillToWinEntryToFirestore(entry: BuildToWinEntry): Promise<void> {
  const cleanPhone = (entry.customerPhone || '').replace(/[^0-9]/g, '').slice(-10);
  if (cleanPhone.length < 10) return;
  const cleanId = (entry.id || `btw-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  const payload: Record<string, unknown> = {
    id: cleanId,
    customerPhone: cleanPhone,
    customerName: (entry.customerName || `Member ${cleanPhone.slice(-4)}`).slice(0, 100),
    purchaseDate: (entry.purchaseDate || getTodayISTDateKey()).slice(0, 20),
    billNumber: (entry.billNumber || `BTW-${Date.now().toString().slice(-6)}`).slice(0, 64),
    billAmount: Math.max(1, Number(entry.billAmount) || 1),
    submittedAt: (entry.submittedAt || new Date().toISOString()).slice(0, 40),
    hasPhoto: Boolean(entry.hasPhoto),
    sentToWhatsApp: Boolean(entry.sentToWhatsApp)
  };
  if (typeof entry.originalBillAmount === 'number' && entry.originalBillAmount >= 0) {
    payload.originalBillAmount = entry.originalBillAmount;
  }
  if (entry.billDetails && entry.billDetails.trim()) {
    payload.billDetails = entry.billDetails.trim().slice(0, 240);
  }

  try {
    await setDoc(doc(db, 'bill_to_win_entries', cleanId), payload);
  } catch (error) {
    logFirestoreError(error, OperationType.CREATE, `bill_to_win_entries/${cleanId}`);
  }
}

export async function fetchCrossDeviceDailyActivity(params: {
  localBills: RedeemedBill[];
  localBillToWinEntries: BuildToWinEntry[];
}): Promise<{
  bills: RedeemedBill[];
  billToWinEntries: BuildToWinEntry[];
}> {
  const billMap = new Map<string, RedeemedBill>();
  params.localBills.forEach((b) => {
    if (b && b.billNumber) billMap.set(b.billNumber.trim().toUpperCase(), b);
  });

  const btwMap = new Map<string, BuildToWinEntry>();
  params.localBillToWinEntries.forEach((e) => {
    if (e && e.id) btwMap.set(e.id, e);
  });

  // 1. Fetch remote redeemed_bills (bounded server-side)
  try {
    const snap = await getDocs(query(collection(db, 'redeemed_bills'), limit(250)));
    snap.docs.forEach((d) => {
      const data = d.data() as Partial<RedeemedBill>;
      if (data && data.billNumber && data.redeemedAt) {
        const key = data.billNumber.trim().toUpperCase();
        const existing = billMap.get(key);
        if (!existing) {
          billMap.set(key, {
            billNumber: data.billNumber,
            billAmount: Number(data.billAmount) || 0,
            redeemedAt: data.redeemedAt,
            claimed: Boolean(data.claimed),
            customerPhone: data.customerPhone,
            customerName: data.customerName,
            prize: data.prize || {
              id: 'remote-prize',
              name: 'Prize Won',
              category: 'Reward',
              description: '',
              tag: 'Reward',
              minAmount: 0,
              maxAmount: 0,
              iconName: 'Gift'
            }
          });
        } else if (data.claimed && !existing.claimed) {
          billMap.set(key, { ...existing, claimed: true });
        }
      }
    });
  } catch (error) {
    logFirestoreError(error, OperationType.LIST, 'redeemed_bills');
  }

  // 2. Fetch remote bill_to_win_entries (bounded server-side)
  try {
    const snap = await getDocs(query(collection(db, 'bill_to_win_entries'), limit(250)));
    snap.docs.forEach((d) => {
      const data = d.data() as Partial<BuildToWinEntry>;
      if (data && data.id && data.customerPhone) {
        const prev = btwMap.get(data.id);
        btwMap.set(data.id, {
          ...(prev || {}),
          id: data.id,
          customerPhone: data.customerPhone,
          customerName: data.customerName || prev?.customerName || 'Valued Member',
          purchaseDate: data.purchaseDate || prev?.purchaseDate || getTodayISTDateKey(),
          billNumber: data.billNumber || prev?.billNumber || '',
          originalBillAmount: data.originalBillAmount ?? prev?.originalBillAmount,
          billAmount: Number(data.billAmount) || prev?.billAmount || 0,
          billDetails: data.billDetails || prev?.billDetails,
          hasPhoto: Boolean(data.hasPhoto ?? prev?.hasPhoto),
          photoPreviewUrl: prev?.photoPreviewUrl,
          submittedAt: data.submittedAt || prev?.submittedAt || new Date().toISOString(),
          sentToWhatsApp: Boolean(data.sentToWhatsApp ?? prev?.sentToWhatsApp)
        });
      }
    });
  } catch (error) {
    logFirestoreError(error, OperationType.LIST, 'bill_to_win_entries');
  }

  const bills = Array.from(billMap.values()).sort(
    (a, b) => new Date(b.redeemedAt).getTime() - new Date(a.redeemedAt).getTime()
  );
  const billToWinEntries = Array.from(btwMap.values()).sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );

  return { bills, billToWinEntries };
}
