import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  limit,
  onSnapshot,
  query,
  setDoc,
  where
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { CoinTransferRecord, SSCoinRequest } from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface RemoteCustomerWallet {
  phone: string;
  name?: string;
  points: number;
  status: 'active' | 'blocked';
  updatedAt: string;
}

export interface RemoteBillToWinEntryPayload {
  id: string;
  customerPhone: string;
  customerName: string;
  purchaseDate: string;
  billNumber: string;
  originalBillAmount?: number;
  billAmount: number;
  billDetails?: string;
  hasPhoto?: boolean;
  submittedAt: string;
  sentToWhatsApp?: boolean;
}

function cleanPhone10(phone: string): string {
  return (phone || '').replace(/[^0-9]/g, '').slice(-10);
}

function sanitizeId(id: string): string {
  const cleaned = (id || '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

let connectionTested = false;

export async function testFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore client is offline; using local cache until reconnected.');
    }
  }
}

export async function syncCustomerWalletToFirestore(wallet: {
  phone: string;
  name?: string;
  points: number;
  status?: 'active' | 'blocked';
}): Promise<void> {
  const phone = cleanPhone10(wallet.phone);
  if (phone.length < 10) return;

  const payload: RemoteCustomerWallet = {
    phone,
    points: Math.max(0, Math.floor(Number(wallet.points) || 0)),
    status: wallet.status === 'blocked' ? 'blocked' : 'active',
    updatedAt: new Date().toISOString().slice(0, 40)
  };
  if (wallet.name && wallet.name.trim()) {
    payload.name = wallet.name.trim().slice(0, 100);
  }

  try {
    await setDoc(doc(db, 'customer_wallets', phone), payload, { merge: true });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `customer_wallets/${phone}`);
    } catch {
      // Non-fatal offline/local cache fallback already committed
    }
  }
}

export async function fetchRemoteCustomerWallet(
  phoneInput: string
): Promise<RemoteCustomerWallet | null> {
  const phone = cleanPhone10(phoneInput);
  if (phone.length < 10) return null;

  try {
    const snap = await getDoc(doc(db, 'customer_wallets', phone));
    if (!snap.exists()) return null;
    const data = snap.data() as RemoteCustomerWallet;
    if (!data || !data.phone) return null;
    return {
      phone: cleanPhone10(data.phone),
      name: data.name,
      points: Math.max(0, Number(data.points) || 0),
      status: data.status === 'blocked' ? 'blocked' : 'active',
      updatedAt: data.updatedAt || new Date().toISOString()
    };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, `customer_wallets/${phone}`);
    } catch {
      return null;
    }
  }
}

function buildCleanTransferPayload(transfer: CoinTransferRecord): CoinTransferRecord {
  const payload: CoinTransferRecord = {
    id: sanitizeId(transfer.id),
    fromPhone: cleanPhone10(transfer.fromPhone),
    fromName: (transfer.fromName || `Member ${cleanPhone10(transfer.fromPhone).slice(-4)}`).slice(0, 100),
    toPhone: cleanPhone10(transfer.toPhone),
    toName: (transfer.toName || `Member ${cleanPhone10(transfer.toPhone).slice(-4)}`).slice(0, 100),
    coins: Math.max(1, Math.floor(Number(transfer.coins) || 1)),
    destination: transfer.destination === 'bill_to_win' ? 'bill_to_win' : 'wallet',
    channel:
      transfer.channel === 'qr_scan' ||
      transfer.channel === 'coin_request' ||
      transfer.channel === 'self_bill_to_win'
        ? transfer.channel
        : 'wallet_transfer',
    createdAt: (transfer.createdAt || new Date().toISOString()).slice(0, 40),
    status: 'completed'
  };

  if (transfer.note && transfer.note.trim()) {
    payload.note = transfer.note.trim().slice(0, 200);
  }
  if (typeof transfer.senderBalanceAfter === 'number' && !isNaN(transfer.senderBalanceAfter)) {
    payload.senderBalanceAfter = Math.max(0, Math.floor(transfer.senderBalanceAfter));
  }
  if (typeof transfer.receiverBalanceAfter === 'number' && !isNaN(transfer.receiverBalanceAfter)) {
    payload.receiverBalanceAfter = Math.max(0, Math.floor(transfer.receiverBalanceAfter));
  }

  return payload;
}

function buildCleanBillToWinPayload(entry: RemoteBillToWinEntryPayload): RemoteBillToWinEntryPayload {
  const cleanPhone = cleanPhone10(entry.customerPhone);
  const payload: RemoteBillToWinEntryPayload = {
    id: sanitizeId(entry.id),
    customerPhone: cleanPhone,
    customerName: (entry.customerName || `Member ${cleanPhone.slice(-4)}`).slice(0, 100),
    purchaseDate: (entry.purchaseDate || new Date().toISOString().slice(0, 10)).slice(0, 20),
    billNumber: (entry.billNumber || `QR-BTW-${Date.now().toString().slice(-6)}`).slice(0, 64),
    billAmount: Math.max(1, Number(entry.billAmount) || 1),
    submittedAt: (entry.submittedAt || new Date().toISOString()).slice(0, 40)
  };

  if (typeof entry.originalBillAmount === 'number' && entry.originalBillAmount >= 0) {
    payload.originalBillAmount = entry.originalBillAmount;
  }
  if (entry.billDetails && entry.billDetails.trim()) {
    payload.billDetails = entry.billDetails.trim().slice(0, 240);
  }
  if (typeof entry.hasPhoto === 'boolean') {
    payload.hasPhoto = entry.hasPhoto;
  }
  if (typeof entry.sentToWhatsApp === 'boolean') {
    payload.sentToWhatsApp = entry.sentToWhatsApp;
  }

  return payload;
}

export async function syncCoinTransferToFirestore(params: {
  transfer: CoinTransferRecord;
  senderWallet: { phone: string; name?: string; points: number; status?: 'active' | 'blocked' };
  receiverWallet: { phone: string; name?: string; points: number; status?: 'active' | 'blocked' };
  billToWinEntry?: RemoteBillToWinEntryPayload;
}): Promise<void> {
  const cleanTransfer = buildCleanTransferPayload(params.transfer);

  // Pull fresh remote receiver wallet first so cross-device wallet credits accumulate accurately
  let finalReceiverPoints = Math.max(0, Math.floor(Number(params.receiverWallet.points) || 0));
  let finalReceiverName = params.receiverWallet.name;
  if (cleanTransfer.destination === 'wallet') {
    const remoteReceiver = await fetchRemoteCustomerWallet(cleanTransfer.toPhone);
    if (remoteReceiver) {
      finalReceiverPoints = Math.max(
        finalReceiverPoints,
        Math.floor(remoteReceiver.points) + cleanTransfer.coins
      );
      if (remoteReceiver.name && !remoteReceiver.name.startsWith('Member ')) {
        finalReceiverName = remoteReceiver.name;
        cleanTransfer.toName = remoteReceiver.name.slice(0, 100);
        cleanTransfer.receiverBalanceAfter = finalReceiverPoints;
      }
    }
  }

  // Write immutable transfer ledger document
  try {
    await setDoc(doc(db, 'coin_transfers', cleanTransfer.id), cleanTransfer);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, `coin_transfers/${cleanTransfer.id}`);
    } catch {
      // Non-fatal fallback
    }
  }

  // Update customer wallet document(s)
  if (cleanTransfer.fromPhone === cleanTransfer.toPhone) {
    await syncCustomerWalletToFirestore(params.senderWallet);
  } else {
    await Promise.all([
      syncCustomerWalletToFirestore(params.senderWallet),
      syncCustomerWalletToFirestore({
        ...params.receiverWallet,
        name: finalReceiverName,
        points: finalReceiverPoints
      })
    ]);
  }

  // Write Bill to Win entry if destination is bill_to_win
  if (params.billToWinEntry) {
    const cleanEntry = buildCleanBillToWinPayload(params.billToWinEntry);
    try {
      await setDoc(doc(db, 'bill_to_win_entries', cleanEntry.id), cleanEntry);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, `bill_to_win_entries/${cleanEntry.id}`);
      } catch {
        // Non-fatal fallback
      }
    }
  }
}

export async function syncCoinRequestToFirestore(req: SSCoinRequest): Promise<void> {
  const fromPhone = cleanPhone10(req.fromPhone);
  const toPhone = cleanPhone10(req.toPhone);
  if (fromPhone.length < 10 || toPhone.length < 10 || fromPhone === toPhone) return;

  const cleanId = sanitizeId(req.id);
  const payload: SSCoinRequest = {
    id: cleanId,
    fromPhone,
    fromName: (req.fromName || `Member ${fromPhone.slice(-4)}`).slice(0, 100),
    toPhone,
    amount: Math.max(1, Math.floor(Number(req.amount) || 1)),
    status: req.status,
    createdAt: (req.createdAt || new Date().toISOString()).slice(0, 40)
  };
  if (req.toName && req.toName.trim()) {
    payload.toName = req.toName.trim().slice(0, 100);
  }
  if (req.note && req.note.trim()) {
    payload.note = req.note.trim().slice(0, 200);
  }
  if (req.respondedAt) {
    payload.respondedAt = req.respondedAt.slice(0, 40);
  }

  try {
    await setDoc(doc(db, 'coin_requests', cleanId), payload, { merge: true });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `coin_requests/${cleanId}`);
    } catch {
      // Non-fatal fallback
    }
  }
}

export function initCustomerWalletAndTransferSync(
  phoneInput: string,
  handlers: {
    onRemoteWallet?: (wallet: RemoteCustomerWallet) => void;
    onRemoteTransfers?: (transfers: CoinTransferRecord[]) => void;
    onRemoteRequests?: (requests: SSCoinRequest[]) => void;
    onRemoteBillToWinEntries?: (entries: RemoteBillToWinEntryPayload[]) => void;
  }
): () => void {
  const cleanPhone = cleanPhone10(phoneInput);
  if (cleanPhone.length < 10) {
    return () => {};
  }

  testFirestoreConnection().catch(() => {});

  const unsubscribers: Array<() => void> = [];
  let sentTransfers: CoinTransferRecord[] = [];
  let receivedTransfers: CoinTransferRecord[] = [];
  let sentRequests: SSCoinRequest[] = [];
  let receivedRequests: SSCoinRequest[] = [];

  const emitTransfers = () => {
    if (!handlers.onRemoteTransfers) return;
    const map = new Map<string, CoinTransferRecord>();
    [...sentTransfers, ...receivedTransfers].forEach((item) => {
      if (item && item.id) map.set(item.id, item);
    });
    const sorted = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    handlers.onRemoteTransfers(sorted);
  };

  const emitRequests = () => {
    if (!handlers.onRemoteRequests) return;
    const map = new Map<string, SSCoinRequest>();
    [...sentRequests, ...receivedRequests].forEach((item) => {
      if (item && item.id) map.set(item.id, item);
    });
    const sorted = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    handlers.onRemoteRequests(sorted);
  };

  // 1. Live wallet document listener
  try {
    const walletRef = doc(db, 'customer_wallets', cleanPhone);
    unsubscribers.push(
      onSnapshot(
        walletRef,
        (snap) => {
          if (snap.exists() && handlers.onRemoteWallet) {
            const data = snap.data() as RemoteCustomerWallet;
            if (data && data.phone) {
              handlers.onRemoteWallet(data);
            }
          }
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.GET, `customer_wallets/${cleanPhone}`);
          } catch {
            // Safe catch in listener
          }
        }
      )
    );
  } catch {
    // ignore listener setup error
  }

  // 2. Sent coin transfers listener
  try {
    const sentQ = query(
      collection(db, 'coin_transfers'),
      where('fromPhone', '==', cleanPhone),
      limit(50)
    );
    unsubscribers.push(
      onSnapshot(
        sentQ,
        (snap) => {
          sentTransfers = snap.docs.map((d) => d.data() as CoinTransferRecord);
          emitTransfers();
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'coin_transfers');
          } catch {
            // Safe catch
          }
        }
      )
    );
  } catch {
    // ignore
  }

  // 3. Received coin transfers listener
  try {
    const recvQ = query(
      collection(db, 'coin_transfers'),
      where('toPhone', '==', cleanPhone),
      limit(50)
    );
    unsubscribers.push(
      onSnapshot(
        recvQ,
        (snap) => {
          receivedTransfers = snap.docs.map((d) => d.data() as CoinTransferRecord);
          emitTransfers();
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'coin_transfers');
          } catch {
            // Safe catch
          }
        }
      )
    );
  } catch {
    // ignore
  }

  // 4. Sent coin requests listener
  try {
    const reqSentQ = query(
      collection(db, 'coin_requests'),
      where('fromPhone', '==', cleanPhone),
      limit(50)
    );
    unsubscribers.push(
      onSnapshot(
        reqSentQ,
        (snap) => {
          sentRequests = snap.docs.map((d) => d.data() as SSCoinRequest);
          emitRequests();
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'coin_requests');
          } catch {
            // Safe catch
          }
        }
      )
    );
  } catch {
    // ignore
  }

  // 5. Received coin requests listener
  try {
    const reqRecvQ = query(
      collection(db, 'coin_requests'),
      where('toPhone', '==', cleanPhone),
      limit(50)
    );
    unsubscribers.push(
      onSnapshot(
        reqRecvQ,
        (snap) => {
          receivedRequests = snap.docs.map((d) => d.data() as SSCoinRequest);
          emitRequests();
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'coin_requests');
          } catch {
            // Safe catch
          }
        }
      )
    );
  } catch {
    // ignore
  }

  // 6. Incoming Bill-to-Win entries listener
  try {
    const btwQ = query(
      collection(db, 'bill_to_win_entries'),
      where('customerPhone', '==', cleanPhone),
      limit(50)
    );
    unsubscribers.push(
      onSnapshot(
        btwQ,
        (snap) => {
          if (handlers.onRemoteBillToWinEntries) {
            const entries = snap.docs.map((d) => d.data() as RemoteBillToWinEntryPayload);
            handlers.onRemoteBillToWinEntries(entries);
          }
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'bill_to_win_entries');
          } catch {
            // Safe catch
          }
        }
      )
    );
  } catch {
    // ignore
  }

  return () => {
    unsubscribers.forEach((unsub) => {
      try {
        unsub();
      } catch {
        // ignore
      }
    });
  };
}
