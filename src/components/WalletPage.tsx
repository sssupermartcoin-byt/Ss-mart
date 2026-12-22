import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  CustomerAccount,
  WalletTransaction,
  CoinTransferRecord,
  CashVoucher,
  SSCoinRequest,
  EarnedBillRecord
} from '../types';
import {
  getWalletTransactions,
  getCoinTransfers,
  getCashVouchers,
  convertPointsToCashVoucher,
  useCashVoucher,
  getCurrentCustomer,
  getCustomerAccounts,
  fetchMemberDirectoryLookup,
  transferSSCoins,
  sendSSCoinsToBillToWin,
  getBillToWinLevelStatus,
  getSSCoinRequests,
  createSSCoinRequest,
  respondToSSCoinRequest,
  submitBillToEarnPoints,
  getEarnedBills,
  checkBillStatusAnywhere,
  isBillAlreadyRedeemed,
  verifyBillNotUsedOnServer,
  validateMinimumBillNumber,
  getActiveStartingBillNumber
} from '../utils/prizeEngine';
import { compressImageFile } from '../utils/imageCompressor';
import { SSLogo } from './SSLogo';
import {
  ArrowLeft,
  Wifi,
  Eye,
  EyeOff,
  Send,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Receipt,
  Coins,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  MessageCircle,
  Search,
  Camera,
  Ticket,
  Trash2,
  Clock,
  XCircle,
  Trophy,
  UserCheck,
  Wallet
} from 'lucide-react';

export type WalletOptionTab = 'transfer' | 'request' | 'history' | 'bill_to_claim';

interface WalletPageProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerAccount;
  onUpdateCustomer: (updated: CustomerAccount) => void;
  initialTab?: WalletOptionTab;
}

export const WalletPage: React.FC<WalletPageProps> = ({
  isOpen,
  onClose,
  customer,
  onUpdateCustomer,
  initialTab = 'transfer'
}) => {
  const [activeTab, setActiveTab] = useState<WalletOptionTab>(initialTab);
  const [showFullPhone, setShowFullPhone] = useState(false);
  const [showPin, setShowPin] = useState(false);

  // Live state synchronized with localStorage & events
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [coinTransfers, setCoinTransfers] = useState<CoinTransferRecord[]>([]);
  const [cashVouchers, setCashVouchers] = useState<CashVoucher[]>([]);
  const [coinRequests, setCoinRequests] = useState<SSCoinRequest[]>([]);
  const [earnedBills, setEarnedBills] = useState<EarnedBillRecord[]>([]);

  // Cash voucher conversion notice
  const [voucherNotice, setVoucherNotice] = useState<string | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [copiedVoucher, setCopiedVoucher] = useState<string | null>(null);

  // Transfer SS Coin state (supports Person-to-Person AND Wallet -> My Bill to Win)
  const [transferMode, setTransferMode] = useState<'person' | 'self_bill_to_win'>('person');
  const [transferDestination, setTransferDestination] = useState<'wallet' | 'bill_to_win'>('wallet');
  const [transferPhone, setTransferPhone] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferSuccess, setTransferSuccess] = useState<string | null>(null);
  const [lastTransferReceipt, setLastTransferReceipt] = useState<CoinTransferRecord | null>(null);
  const [recipientLookup, setRecipientLookup] = useState<{
    loading: boolean;
    name: string;
    found: boolean;
  }>({ loading: false, name: '', found: false });

  // Self Wallet -> Bill to Win quick input
  const [selfBtwCoins, setSelfBtwCoins] = useState('');
  const [selfBtwNote, setSelfBtwNote] = useState('');

  // Request SS Coin state
  const [requestPhone, setRequestPhone] = useState('');
  const [requestAmount, setRequestAmount] = useState('');
  const [requestNote, setRequestNote] = useState('');
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSuccess, setRequestSuccess] = useState<string | null>(null);
  const [lastCreatedRequest, setLastCreatedRequest] = useState<SSCoinRequest | null>(null);

  // Coin History state
  const [historyFilter, setHistoryFilter] = useState<'all' | 'transfers' | 'earn' | 'redeem'>('all');
  const [transferDirectionFilter, setTransferDirectionFilter] = useState<'all' | 'sent' | 'received'>('all');
  const [historySearch, setHistorySearch] = useState('');
  const [copiedRefId, setCopiedRefId] = useState<string | null>(null);

  // Bill to Claim SS Coin state
  const [billDate, setBillDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [billNumber, setBillNumber] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash');
  const [billPhotoDataUrl, setBillPhotoDataUrl] = useState<string | undefined>(undefined);
  const [billPhotoName, setBillPhotoName] = useState<string | undefined>(undefined);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [billError, setBillError] = useState<string | null>(null);
  const [billSuccess, setBillSuccess] = useState<string | null>(null);
  const [isVerifyingBill, setIsVerifyingBill] = useState(false);
  const [serverBillError, setServerBillError] = useState<string | null>(null);
  const billFileInputRef = useRef<HTMLInputElement | null>(null);

  const cleanCustomerPhone = useMemo(
    () => (customer.whatsappNumber || '').replace(/[^0-9]/g, '').slice(-10),
    [customer.whatsappNumber]
  );

  const refreshWalletData = () => {
    setTransactions(getWalletTransactions(customer.whatsappNumber));
    setCoinTransfers(getCoinTransfers(customer.whatsappNumber));
    setCashVouchers(getCashVouchers(customer.whatsappNumber));
    setCoinRequests(getSSCoinRequests(customer.whatsappNumber));
    const allEarned = getEarnedBills();
    setEarnedBills(
      allEarned.filter(
        (b) => b.customerPhone.replace(/[^0-9]/g, '').slice(-10) === cleanCustomerPhone
      )
    );
    const latest = getCurrentCustomer();
    if (latest && latest.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanCustomerPhone) {
      if (latest.points !== customer.points) {
        onUpdateCustomer(latest);
      }
    }
  };

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      refreshWalletData();
      setTransferError(null);
      setTransferSuccess(null);
      setLastTransferReceipt(null);
      setRequestError(null);
      setRequestSuccess(null);
      setBillError(null);
      setBillSuccess(null);
      setVoucherError(null);
      setVoucherNotice(null);
    }
  }, [isOpen, initialTab, customer.whatsappNumber]);

  useEffect(() => {
    const onSync = () => refreshWalletData();
    window.addEventListener('ss_wallet_updated', onSync);
    window.addEventListener('ss_coin_transfers_updated', onSync);
    window.addEventListener('ss_coin_requests_updated', onSync);
    window.addEventListener('ss_build_to_win_updated', onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener('ss_wallet_updated', onSync);
      window.removeEventListener('ss_coin_transfers_updated', onSync);
      window.removeEventListener('ss_coin_requests_updated', onSync);
      window.removeEventListener('ss_build_to_win_updated', onSync);
      window.removeEventListener('storage', onSync);
    };
  }, [customer.whatsappNumber, customer.points]);

  // Lookup recipient member name whenever 10 digits typed in Person-to-Person transfer
  useEffect(() => {
    const cleanTarget = transferPhone.replace(/[^0-9]/g, '');
    if (cleanTarget.length !== 10 || cleanTarget === cleanCustomerPhone) {
      setRecipientLookup({ loading: false, name: '', found: false });
      return;
    }

    let cancelled = false;
    setRecipientLookup({ loading: true, name: '', found: false });
    fetchMemberDirectoryLookup(cleanTarget)
      .then((res) => {
        if (!cancelled) {
          setRecipientLookup({ loading: false, name: res.name, found: res.found });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRecipientLookup({ loading: false, name: '', found: false });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [transferPhone, cleanCustomerPhone]);

  // Real-time bill validation for Bill to Claim SS Coin
  const activeMinBill = getActiveStartingBillNumber();
  const trimmedBillNo = billNumber.trim().toUpperCase();
  const billMinValidation =
    trimmedBillNo.length >= 1
      ? validateMinimumBillNumber(trimmedBillNo, activeMinBill)
      : { isValid: true, numericVal: 0 };
  const isBillBelowMinimum = trimmedBillNo.length >= 1 && !billMinValidation.isValid;
  const localBillStatus =
    trimmedBillNo.length >= 3 && billMinValidation.isValid
      ? checkBillStatusAnywhere(trimmedBillNo)
      : { isUsed: false };
  const localRedeemedFallback =
    trimmedBillNo.length >= 3 && billMinValidation.isValid
      ? isBillAlreadyRedeemed(trimmedBillNo)
      : null;

  const activeBillLockError =
    (isBillBelowMinimum
      ? billMinValidation.message || `Bill No must be ${activeMinBill} or above.`
      : null) ||
    (localBillStatus.isUsed ? localBillStatus.message : null) ||
    (localRedeemedFallback ? localRedeemedFallback.prize.description : null) ||
    serverBillError;

  useEffect(() => {
    setServerBillError(null);
    if (
      !trimmedBillNo ||
      trimmedBillNo.length < 3 ||
      isBillBelowMinimum ||
      localBillStatus.isUsed ||
      localRedeemedFallback
    ) {
      setIsVerifyingBill(false);
      return;
    }

    let cancelled = false;
    setIsVerifyingBill(true);
    const timer = setTimeout(() => {
      verifyBillNotUsedOnServer(trimmedBillNo)
        .then((res) => {
          if (!cancelled && res.isUsed) {
            setServerBillError(
              res.message ||
                `Bill #${trimmedBillNo} has already been used! One bill works only once.`
            );
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setIsVerifyingBill(false);
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedBillNo, isBillBelowMinimum, localBillStatus.isUsed, Boolean(localRedeemedFallback)]);

  // Recent quick-pick members from previous transfers and registered accounts
  const recentMembers = useMemo(() => {
    if (!isOpen) return [];
    const map = new Map<string, { phone: string; name: string }>();
    coinTransfers.forEach((tr) => {
      const f = tr.fromPhone.replace(/[^0-9]/g, '').slice(-10);
      const t = tr.toPhone.replace(/[^0-9]/g, '').slice(-10);
      if (t && t !== cleanCustomerPhone && !map.has(t)) {
        map.set(t, { phone: t, name: tr.toName || `Member ${t.slice(-4)}` });
      }
      if (f && f !== cleanCustomerPhone && !map.has(f)) {
        map.set(f, { phone: f, name: tr.fromName || `Member ${f.slice(-4)}` });
      }
    });
    getCustomerAccounts().forEach((acc) => {
      const p = (acc.whatsappNumber || '').replace(/[^0-9]/g, '').slice(-10);
      if (p.length === 10 && p !== cleanCustomerPhone && !map.has(p)) {
        map.set(p, { phone: p, name: acc.name || `Member ${p.slice(-4)}` });
      }
    });
    return Array.from(map.values()).slice(0, 6);
  }, [coinTransfers, cleanCustomerPhone, isOpen]);

  if (!isOpen) return null;

  const currentCoins = customer.points || 0;
  const cashValue = ((currentCoins / 1000) * 100).toFixed(2);
  const progressPercent = Math.min(100, ((currentCoins % 1000) / 1000) * 100);
  const coinsNeededForNextVoucher = currentCoins >= 1000 ? 0 : Math.max(0, 1000 - currentCoins);

  const maskedPhone =
    cleanCustomerPhone.length >= 10
      ? `+91 ${cleanCustomerPhone.slice(0, 2)}••••${cleanCustomerPhone.slice(-4)}`
      : `+91 ${customer.whatsappNumber}`;
  const fullPhone = `+91 ${cleanCustomerPhone || customer.whatsappNumber}`;
  const customerPin = customer.transferPin || customer.password || cleanCustomerPhone.slice(-4) || '0000';

  const incomingRequests = coinRequests.filter(
    (r) => r.toPhone.replace(/[^0-9]/g, '').slice(-10) === cleanCustomerPhone
  );
  const sentRequests = coinRequests.filter(
    (r) => r.fromPhone.replace(/[^0-9]/g, '').slice(-10) === cleanCustomerPhone
  );
  const pendingIncomingCount = incomingRequests.filter((r) => r.status === 'pending').length;

  const filteredTransactions = transactions.filter((txn) => {
    if (historyFilter === 'earn' && txn.type !== 'earn') return false;
    if (historyFilter === 'redeem' && txn.type !== 'redeem') return false;
    if (historySearch.trim()) {
      const q = historySearch.trim().toLowerCase();
      return (
        txn.description.toLowerCase().includes(q) ||
        String(txn.points).includes(q) ||
        (txn.counterpartyName || '').toLowerCase().includes(q) ||
        (txn.counterpartyPhone || '').includes(q) ||
        (txn.transferId || '').toLowerCase().includes(q) ||
        new Date(txn.date).toLocaleDateString('en-IN').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredTransfers = coinTransfers.filter((tr) => {
    const isSender = tr.fromPhone.replace(/[^0-9]/g, '').slice(-10) === cleanCustomerPhone;
    const isReceiver =
      tr.toPhone.replace(/[^0-9]/g, '').slice(-10) === cleanCustomerPhone && !isSender;
    if (transferDirectionFilter === 'sent' && !isSender) return false;
    if (transferDirectionFilter === 'received' && !isReceiver) return false;
    if (historySearch.trim()) {
      const q = historySearch.trim().toLowerCase();
      return (
        tr.id.toLowerCase().includes(q) ||
        tr.fromName.toLowerCase().includes(q) ||
        tr.fromPhone.includes(q) ||
        tr.toName.toLowerCase().includes(q) ||
        tr.toPhone.includes(q) ||
        (tr.note || '').toLowerCase().includes(q) ||
        String(tr.coins).includes(q)
      );
    }
    return true;
  });

  const totalSentCoins = coinTransfers
    .filter((t) => t.fromPhone.replace(/[^0-9]/g, '').slice(-10) === cleanCustomerPhone)
    .reduce((sum, t) => sum + t.coins, 0);
  const totalReceivedCoins = coinTransfers
    .filter(
      (t) =>
        t.toPhone.replace(/[^0-9]/g, '').slice(-10) === cleanCustomerPhone &&
        t.fromPhone.replace(/[^0-9]/g, '').slice(-10) !== cleanCustomerPhone &&
        t.destination === 'wallet'
    )
    .reduce((sum, t) => sum + t.coins, 0);

  const myBillToWinStatus = getBillToWinLevelStatus(customer.whatsappNumber);

  const parsedBillAmtNum = parseFloat(billAmount);
  const previewClaimCoins =
    !isNaN(parsedBillAmtNum) && parsedBillAmtNum >= 100 ? Math.floor(parsedBillAmtNum / 100) : 0;

  // Claim ₹100 Cash Voucher from ATM card bar
  const handleClaimVoucher = (coinsToRedeem: number = 1000) => {
    setVoucherError(null);
    setVoucherNotice(null);
    if (currentCoins < coinsToRedeem) {
      setVoucherError(
        `Need ${coinsToRedeem.toLocaleString()} SS Coins to claim a cash voucher (Balance: ${currentCoins.toLocaleString()} SS Coins).`
      );
      return;
    }
    const res = convertPointsToCashVoucher(customer.whatsappNumber, coinsToRedeem);
    if (res.success && res.voucher) {
      const updated = getCurrentCustomer() || { ...customer, points: res.remainingPoints || 0 };
      onUpdateCustomer(updated);
      refreshWalletData();
      setVoucherNotice(
        `₹${res.voucher.cashAmount} Cash Discount Voucher claimed! Code: ${res.voucher.code}`
      );
      setTimeout(() => setVoucherNotice(null), 6000);
    } else {
      setVoucherError(res.error || 'Could not claim cash voucher.');
    }
  };

  const handleUseVoucher = (code: string) => {
    const res = useCashVoucher(code);
    if (res.success) {
      refreshWalletData();
      setVoucherNotice(`Voucher ${code} marked as USED at counter.`);
      setTimeout(() => setVoucherNotice(null), 4000);
    } else {
      setVoucherError(res.error || 'Unable to mark voucher used.');
    }
  };

  const handleCopyVoucher = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedVoucher(code);
    setTimeout(() => setCopiedVoucher(null), 2000);
  };

  const handleCopyTransferRef = (refId: string) => {
    navigator.clipboard?.writeText(refId);
    setCopiedRefId(refId);
    setTimeout(() => setCopiedRefId(null), 2000);
  };

  const handleShareTransferWhatsApp = (tr: CoinTransferRecord) => {
    const isSelfBtw = tr.fromPhone === tr.toPhone && tr.destination === 'bill_to_win';
    const text =
      `🪙 *SS SUPER MARKET — SS COIN TRANSFER RECEIPT*\n\n` +
      `🆔 Ref ID: ${tr.id}\n` +
      `📤 From: ${tr.fromName} (+91 ${tr.fromPhone})\n` +
      (isSelfBtw
        ? `🏆 Destination: My Bill to Win Progress\n`
        : `📥 To: ${tr.toName} (+91 ${tr.toPhone})\n🎯 Destination: ${
            tr.destination === 'bill_to_win' ? 'Bill to Win' : 'SS Coin Wallet'
          }\n`) +
      `🪙 Coins: ${tr.coins.toLocaleString()} SS Coins\n` +
      (tr.note ? `📝 Note: ${tr.note}\n` : '') +
      `🕒 Date: ${new Date(tr.createdAt).toLocaleString('en-IN')}\n` +
      `Store: sssmart.in`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError(null);
    setTransferSuccess(null);
    setLastTransferReceipt(null);

    if (transferMode === 'self_bill_to_win') {
      const amt = parseInt(selfBtwCoins, 10);
      const res = sendSSCoinsToBillToWin({
        senderPhone: customer.whatsappNumber,
        recipientPhone: customer.whatsappNumber,
        recipientName: customer.name,
        coins: amt,
        note: selfBtwNote.trim() || 'Wallet to Bill to Win Transfer',
        channel: 'self_bill_to_win'
      });

      if (res.success && res.updatedSender) {
        onUpdateCustomer(res.updatedSender);
        refreshWalletData();
        setLastTransferReceipt(res.transferRecord || null);
        setTransferSuccess(
          `Moved ${amt.toLocaleString()} SS Coins from Wallet to your Bill to Win progress! (Active: ₹${(
            res.recipientLevelStatus?.activeBalance || 0
          ).toLocaleString('en-IN')})`
        );
        setSelfBtwCoins('');
        setSelfBtwNote('');
      } else {
        setTransferError(res.error || 'Could not transfer coins to Bill to Win.');
      }
      return;
    }

    const amt = parseInt(transferAmount, 10);
    if (transferDestination === 'bill_to_win') {
      const cleanRecipient = transferPhone.replace(/[^0-9]/g, '').slice(-10);
      if (cleanRecipient === cleanCustomerPhone) {
        setTransferError(
          'உங்கள் சொந்த Bill to Win-க்கு மாற்ற மேலே உள்ள "Wallet -> Bill to Win" தேர்வு செய்யவும்.'
        );
        return;
      }
      const res = sendSSCoinsToBillToWin({
        senderPhone: customer.whatsappNumber,
        recipientPhone: transferPhone,
        recipientName: recipientLookup.name || undefined,
        coins: amt,
        note: transferNote,
        channel: 'wallet_transfer'
      });
      if (res.success && res.updatedSender) {
        onUpdateCustomer(res.updatedSender);
        refreshWalletData();
        setLastTransferReceipt(res.transferRecord || null);
        setTransferSuccess(
          `Successfully transferred ${amt.toLocaleString()} SS Coins to ${
            res.transferRecord?.toName || `+91 ${cleanRecipient}`
          } (Bill to Win)!`
        );
        setTransferPhone('');
        setTransferAmount('');
        setTransferNote('');
      } else {
        setTransferError(res.error || 'Failed to transfer SS Coins to Bill to Win.');
      }
      return;
    }

    const res = transferSSCoins({
      senderPhone: customer.whatsappNumber,
      recipientPhone: transferPhone,
      recipientName: recipientLookup.name || undefined,
      amount: amt,
      note: transferNote,
      channel: 'wallet_transfer'
    });

    if (res.success && res.updatedSender) {
      onUpdateCustomer(res.updatedSender);
      refreshWalletData();
      const recipientClean = transferPhone.replace(/[^0-9]/g, '').slice(-10);
      setLastTransferReceipt(res.transferRecord || null);
      setTransferSuccess(
        `Successfully transferred ${amt.toLocaleString()} SS Coins to ${
          res.transferRecord?.toName || `+91 ${recipientClean}`
        }!`
      );
      setTransferPhone('');
      setTransferAmount('');
      setTransferNote('');
    } else {
      setTransferError(res.error || 'Failed to transfer SS Coins.');
    }
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRequestError(null);
    setRequestSuccess(null);
    setLastCreatedRequest(null);

    const amt = parseInt(requestAmount, 10);
    const res = createSSCoinRequest({
      requesterPhone: customer.whatsappNumber,
      requesterName: customer.name,
      targetPhone: requestPhone,
      amount: amt,
      note: requestNote
    });

    if (res.success && res.request) {
      refreshWalletData();
      setLastCreatedRequest(res.request);
      setRequestSuccess(
        `Request for ${amt.toLocaleString()} SS Coins sent to +91 ${res.request.toPhone}!`
      );
      setRequestPhone('');
      setRequestAmount('');
      setRequestNote('');
    } else {
      setRequestError(res.error || 'Failed to send SS Coin request.');
    }
  };

  const handleRespondToRequest = (requestId: string, action: 'accept' | 'decline') => {
    setRequestError(null);
    setRequestSuccess(null);
    const res = respondToSSCoinRequest({
      requestId,
      action,
      responderPhone: customer.whatsappNumber
    });
    if (res.success) {
      if (res.updatedResponder) {
        onUpdateCustomer(res.updatedResponder);
      }
      refreshWalletData();
      setRequestSuccess(
        action === 'accept'
          ? `Approved & sent ${res.request?.amount.toLocaleString()} SS Coins to +91 ${res.request?.fromPhone}!`
          : `Declined SS Coin request from +91 ${res.request?.fromPhone}.`
      );
    } else {
      setRequestError(res.error || 'Could not process request.');
    }
  };

  const handleBillPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setBillError('Please select a valid bill image.');
      return;
    }
    setBillError(null);
    setIsProcessingPhoto(true);
    setBillPhotoName(file.name);
    try {
      const compressed = await compressImageFile(file, 960, 0.78);
      setBillPhotoDataUrl(compressed.dataUrl);
    } catch {
      const reader = new FileReader();
      reader.onload = (ev) => setBillPhotoDataUrl((ev.target?.result as string) || undefined);
      reader.readAsDataURL(file);
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleBillToClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBillError(null);
    setBillSuccess(null);

    if (activeBillLockError) {
      setBillError(activeBillLockError);
      return;
    }

    if (trimmedBillNo.length >= 3) {
      const serverCheck = await verifyBillNotUsedOnServer(trimmedBillNo);
      if (serverCheck.isUsed) {
        setBillError(
          serverCheck.message ||
            `Bill #${trimmedBillNo} has already been used! One bill works only once.`
        );
        return;
      }
    }

    const res = submitBillToEarnPoints({
      customerPhone: customer.whatsappNumber,
      billNumber: trimmedBillNo,
      billDate,
      billAmount: parsedBillAmtNum,
      paymentMethod,
      billImageUrl: billPhotoDataUrl,
      billImageName: billPhotoName
    });

    if (res.success && res.pointsEarned) {
      if (res.updatedAccount) {
        onUpdateCustomer(res.updatedAccount);
      }
      refreshWalletData();
      setBillSuccess(
        `+${res.pointsEarned.toLocaleString()} SS Coins credited from Bill #${trimmedBillNo}!`
      );
      setBillNumber('');
      setBillAmount('');
      setBillPhotoDataUrl(undefined);
      setBillPhotoName(undefined);
    } else {
      setBillError(res.error || 'Failed to claim SS Coins from bill.');
    }
  };

  const activeCashVouchers = cashVouchers.filter((v) => v.status === 'active');

  return (
    <div className="fixed inset-0 z-50 w-full h-full overflow-y-auto bg-slate-50 text-slate-900 flex flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            id="btn-wallet-page-back"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-black tracking-tight text-white truncate">
              SS Coin Wallet
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              SS Super Market · sssmart.in
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:block text-right">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
              SS Coin Balance
            </span>
            <span className="text-sm font-black font-mono text-amber-300 tabular-nums">
              {currentCoins.toLocaleString()} SS Coins
            </span>
          </div>
          <SSLogo className="w-9 h-9 rounded-xl shadow-xs shrink-0" />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6 flex-1">
        {/* 1. ATM DETAILS CARD */}
        <section aria-label="SS Coin ATM Card Details" className="space-y-3">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white p-5 sm:p-7 shadow-xl border border-slate-800">
            {/* Subtle Metallic Sheen */}
            <div
              className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-[#E6007E]/15 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative space-y-5">
              {/* ATM Top Row: Brand & Contactless */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                    SS Coin ATM Card
                  </span>
                  <h2 className="text-base sm:text-lg font-black tracking-wide text-white">
                    SS SUPER MARKET
                  </h2>
                </div>

                <div className="flex items-center gap-2 text-slate-300 shrink-0">
                  <Wifi className="w-5 h-5 rotate-90 text-slate-300" />
                  <span className="text-xs font-mono font-bold text-slate-300">sssmart.in</span>
                </div>
              </div>

              {/* EMV Chip + Card Number (Customer Phone) + Coin Balance */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    {/* Realistic EMV Chip */}
                    <div
                      className="w-11 h-8 rounded-md bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 border border-amber-200/60 shadow-inner flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <div className="w-7 h-5 border border-amber-800/40 rounded-xs grid grid-cols-2 gap-px p-0.5">
                        <div className="border-r border-amber-800/30" />
                        <div />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base sm:text-lg font-bold tracking-wider text-white tabular-nums">
                        {showFullPhone ? fullPhone : maskedPhone}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowFullPhone((prev) => !prev)}
                        className="min-w-[36px] min-h-[36px] rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                        title={showFullPhone ? 'Hide mobile number' : 'Show full mobile number'}
                        aria-label={showFullPhone ? 'Hide mobile number' : 'Show full mobile number'}
                      >
                        {showFullPhone ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live SS Coin Balance */}
                <div className="sm:text-right">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                    Available SS Coin Balance
                  </span>
                  <div className="flex sm:justify-end items-baseline gap-2">
                    <span
                      id="wallet-page-coin-balance"
                      className="text-3xl sm:text-4xl font-black font-mono text-amber-300 tabular-nums"
                    >
                      {currentCoins.toLocaleString()}
                    </span>
                    <span className="text-sm font-black text-amber-200">SS Coins</span>
                  </div>
                  <p className="text-xs font-mono text-emerald-300 font-semibold tabular-nums mt-0.5">
                    Cash Value: ₹{cashValue} (1,000 SS Coins = ₹100)
                  </p>
                </div>
              </div>

              {/* Next Cash Voucher Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                  <span>
                    {currentCoins >= 1000
                      ? 'Ready to claim ₹100 Cash Discount Voucher'
                      : `${coinsNeededForNextVoucher.toLocaleString()} SS Coins more for next ₹100 Cash Voucher`}
                  </span>
                  <span className="font-mono tabular-nums text-amber-300">
                    {(currentCoins % 1000).toLocaleString()} / 1,000 SS Coins
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-[#E6007E] transition-all duration-300"
                    style={{ width: `${currentCoins >= 1000 && currentCoins % 1000 === 0 ? 100 : progressPercent}%` }}
                  />
                </div>
              </div>

              {/* ATM Bottom Strip: Holder Name, Valid Thru, PIN, Quick Claim Cash */}
              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex flex-wrap items-center gap-5">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                      Card Holder
                    </span>
                    <span className="font-bold text-white uppercase tracking-wide">
                      {customer.name || 'SS Member'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                      Valid Thru
                    </span>
                    <span className="font-mono font-bold text-white tabular-nums">12/29</span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                      ATM PIN
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-white tabular-nums">
                        {showPin ? customerPin : '••••'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPin((p) => !p)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                        aria-label={showPin ? 'Hide ATM PIN' : 'Show ATM PIN'}
                      >
                        {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    id="btn-wallet-quick-bill-to-win"
                    onClick={() => {
                      setActiveTab('transfer');
                      setTransferMode('self_bill_to_win');
                      setTransferError(null);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span>Transfer to Bill to Win</span>
                  </button>

                  <button
                    type="button"
                    id="btn-wallet-claim-cash"
                    onClick={() => handleClaimVoucher(1000)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                      currentCoins >= 1000
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'bg-white/10 hover:bg-white/15 text-slate-200 border border-white/15'
                    }`}
                  >
                    <Ticket className="w-4 h-4 shrink-0" />
                    <span>Claim ₹100 Cash Voucher</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {voucherNotice && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{voucherNotice}</span>
            </div>
          )}

          {voucherError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{voucherError}</span>
            </div>
          )}

          {/* Active Cash Vouchers Strip (if any) */}
          {activeCashVouchers.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
                  Active Cash Discount Vouchers ({activeCashVouchers.length})
                </h3>
                <span className="text-[11px] text-slate-500">Show code at SS billing counter</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeCashVouchers.map((v) => (
                  <div
                    key={v.code}
                    className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900">₹{v.cashAmount} Cash Off</p>
                      <p className="text-xs font-mono font-bold text-amber-800 truncate">{v.code}</p>
                      <p className="text-[11px] text-slate-500">
                        {v.pointsRedeemed.toLocaleString()} SS Coins redeemed
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyVoucher(v.code)}
                        className="min-w-[36px] min-h-[36px] px-2.5 rounded-lg bg-white border border-amber-200 hover:bg-amber-100 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        title="Copy voucher code"
                      >
                        {copiedVoucher === v.code ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUseVoucher(v.code)}
                        className="min-h-[36px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        Mark Used
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 2. 4 REQUIRED WALLET OPTIONS DIRECTLY BELOW ATM DETAILS */}
        <section aria-label="SS Coin Wallet Options" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            id="btn-wallet-tab-transfer"
            onClick={() => setActiveTab('transfer')}
            className={`min-h-[84px] p-3.5 rounded-2xl border flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer active:scale-[0.98] ${
              activeTab === 'transfer'
                ? 'bg-[#E6007E] text-white border-[#E6007E] shadow-md'
                : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                activeTab === 'transfer' ? 'bg-white/20 text-white' : 'bg-pink-50 text-[#E6007E]'
              }`}
            >
              <Send className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-black leading-tight">Transfer Coin</span>
          </button>

          <button
            type="button"
            id="btn-wallet-tab-request"
            onClick={() => setActiveTab('request')}
            className={`relative min-h-[84px] p-3.5 rounded-2xl border flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer active:scale-[0.98] ${
              activeTab === 'request'
                ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
            }`}
          >
            {pendingIncomingCount > 0 && (
              <span className="absolute top-2 right-2 min-w-[20px] h-5 px-1.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center tabular-nums">
                {pendingIncomingCount}
              </span>
            )}
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                activeTab === 'request' ? 'bg-white/15 text-amber-300' : 'bg-amber-50 text-amber-700'
              }`}
            >
              <ArrowDownLeft className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-black leading-tight">Request Coin</span>
          </button>

          <button
            type="button"
            id="btn-wallet-tab-history"
            onClick={() => setActiveTab('history')}
            className={`min-h-[84px] p-3.5 rounded-2xl border flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer active:scale-[0.98] ${
              activeTab === 'history'
                ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                activeTab === 'history' ? 'bg-white/15 text-sky-300' : 'bg-sky-50 text-sky-700'
              }`}
            >
              <History className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-black leading-tight">Coin History</span>
          </button>

          <button
            type="button"
            id="btn-wallet-tab-bill"
            onClick={() => setActiveTab('bill_to_claim')}
            className={`min-h-[84px] p-3.5 rounded-2xl border flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer active:scale-[0.98] ${
              activeTab === 'bill_to_claim'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                activeTab === 'bill_to_claim'
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              <Receipt className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-black leading-tight">
              Bill to Claim Coin
            </span>
          </button>
        </section>

        {/* 3. ACTIVE TAB WORKSPACE */}
        <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-xs">
          {/* TAB 1: TRANSFER COIN (PERSON-TO-PERSON + WALLET TO BILL TO WIN) */}
          {activeTab === 'transfer' && (
            <div className="space-y-6">
              <form onSubmit={handleTransferSubmit} className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="space-y-0.5">
                    <h2 className="text-lg font-black text-slate-900">Transfer SS Coin</h2>
                    <p className="text-xs text-slate-500">
                      Send SS Coins to another person OR move your Wallet coins to Bill to Win.
                    </p>
                  </div>

                  {/* Mode Switcher: Person-to-Person vs Wallet -> My Bill to Win */}
                  <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 border border-slate-200 gap-1 shrink-0">
                    <button
                      type="button"
                      id="btn-transfer-mode-person"
                      onClick={() => {
                        setTransferMode('person');
                        setTransferError(null);
                      }}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        transferMode === 'person'
                          ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Send className="w-3.5 h-3.5 text-[#E6007E]" />
                      <span>To Another Person</span>
                    </button>
                    <button
                      type="button"
                      id="btn-transfer-mode-self-btw"
                      onClick={() => {
                        setTransferMode('self_bill_to_win');
                        setTransferError(null);
                      }}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        transferMode === 'self_bill_to_win'
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Wallet → Bill to Win</span>
                    </button>
                  </div>
                </div>

                {transferSuccess && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3">
                    <div className="flex items-start gap-2 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{transferSuccess}</span>
                    </div>

                    {lastTransferReceipt && (
                      <div className="p-3 rounded-xl bg-white border border-emerald-200/80 text-xs space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">Ref ID</span>
                          <span className="font-mono font-bold text-slate-900">
                            {lastTransferReceipt.id}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">From</span>
                          <span className="font-semibold text-slate-800">
                            {lastTransferReceipt.fromName} (+91 {lastTransferReceipt.fromPhone})
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">To</span>
                          <span className="font-semibold text-slate-800">
                            {lastTransferReceipt.fromPhone === lastTransferReceipt.toPhone &&
                            lastTransferReceipt.destination === 'bill_to_win'
                              ? 'My Bill to Win Progress'
                              : `${lastTransferReceipt.toName} (+91 ${lastTransferReceipt.toPhone})`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">Destination</span>
                          <span className="font-bold text-[#E6007E]">
                            {lastTransferReceipt.destination === 'bill_to_win'
                              ? 'Bill to Win (0–4 Lakhs)'
                              : 'SS Coin Wallet'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => handleShareTransferWhatsApp(lastTransferReceipt)}
                            className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Share Receipt</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('history');
                              setHistoryFilter('transfers');
                            }}
                            className="text-xs font-black text-[#E6007E] hover:underline cursor-pointer"
                          >
                            View in Coin History →
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {transferError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{transferError}</span>
                  </div>
                )}

                {transferMode === 'self_bill_to_win' ? (
                  /* MODE B: TRANSFER OWN WALLET COINS -> OWN BILL TO WIN */
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-slate-900 text-white grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                      <div>
                        <span className="text-[11px] text-slate-400 block">
                          Wallet SS Coins Available
                        </span>
                        <span className="text-lg font-black font-mono text-amber-300 tabular-nums">
                          {currentCoins.toLocaleString()} SS Coins
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-400 block">
                          Active Bill to Win Level
                        </span>
                        <span className="text-sm font-black text-white">
                          Level {myBillToWinStatus.currentLevelNumber} ·{' '}
                          {myBillToWinStatus.currentLevel.prizeTitle}
                        </span>
                      </div>
                      <div className="sm:text-right">
                        <span className="text-[11px] text-slate-400 block">
                          Bill to Win Progress
                        </span>
                        <span className="text-sm font-black font-mono text-emerald-300 tabular-nums">
                          ₹{myBillToWinStatus.activeBalance.toLocaleString('en-IN')} /{' '}
                          {myBillToWinStatus.currentLevel.targetLabel}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="self-btw-coins-input"
                          className="text-xs font-bold text-slate-700 block"
                        >
                          SS Coins to Move to Bill to Win
                        </label>
                        <input
                          id="self-btw-coins-input"
                          type="number"
                          min={1}
                          max={Math.max(1, currentCoins)}
                          value={selfBtwCoins}
                          onChange={(e) => setSelfBtwCoins(e.target.value)}
                          placeholder="e.g. 100"
                          className="w-full px-3.5 py-3 rounded-xl border border-slate-300 focus:border-slate-900 bg-slate-50 text-sm font-mono font-bold text-slate-900 focus:outline-none"
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="self-btw-note-input"
                          className="text-xs font-bold text-slate-700 block"
                        >
                          Note (Optional)
                        </label>
                        <input
                          id="self-btw-note-input"
                          type="text"
                          value={selfBtwNote}
                          onChange={(e) => setSelfBtwNote(e.target.value)}
                          placeholder="e.g. Boost Level progress"
                          className="w-full px-3.5 py-3 rounded-xl border border-slate-300 focus:border-slate-900 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500 mr-1">
                        Quick Select:
                      </span>
                      {[50, 100, 250, 500].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setSelfBtwCoins(String(preset))}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold font-mono tabular-nums cursor-pointer"
                        >
                          {preset} SS Coins
                        </button>
                      ))}
                      {currentCoins > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelfBtwCoins(String(currentCoins))}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-black font-mono tabular-nums cursor-pointer"
                        >
                          All ({currentCoins.toLocaleString()})
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500">
                      1 SS Coin = ₹1 Bill to Win progress added instantly without bill number restrictions.
                    </p>

                    <button
                      type="submit"
                      id="btn-submit-self-btw-transfer"
                      disabled={currentCoins <= 0}
                      className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-black flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Trophy className="w-4 h-4 text-amber-400" />
                      <span>Transfer Coins to My Bill to Win</span>
                    </button>
                  </div>
                ) : (
                  /* MODE A: PERSON-TO-PERSON TRANSFER (WALLET OR BILL TO WIN) */
                  <div className="space-y-4">
                    {/* Destination toggle for recipient */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setTransferDestination('wallet')}
                        className={`min-h-[54px] p-3 rounded-2xl border-2 text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                          transferDestination === 'wallet'
                            ? 'bg-pink-50/70 border-[#E6007E] text-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Wallet
                          className={`w-4 h-4 shrink-0 ${
                            transferDestination === 'wallet' ? 'text-[#E6007E]' : 'text-slate-500'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-black">Recipient Wallet</p>
                          <p className="text-[10px] text-slate-500 truncate">
                            Credit to their SS Coin Wallet
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTransferDestination('bill_to_win')}
                        className={`min-h-[54px] p-3 rounded-2xl border-2 text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                          transferDestination === 'bill_to_win'
                            ? 'bg-emerald-50/80 border-emerald-600 text-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Trophy
                          className={`w-4 h-4 shrink-0 ${
                            transferDestination === 'bill_to_win'
                              ? 'text-emerald-700'
                              : 'text-slate-500'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-black">Recipient Bill to Win</p>
                          <p className="text-[10px] text-slate-500 truncate">
                            Boost their Bill to Win level
                          </p>
                        </div>
                      </button>
                    </div>

                    {/* Recent / Registered Members Quick-Pick */}
                    {recentMembers.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-bold text-slate-500 block">
                          Quick Pick Member:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {recentMembers.map((m) => (
                            <button
                              key={m.phone}
                              type="button"
                              onClick={() => setTransferPhone(m.phone)}
                              className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                                transferPhone === m.phone
                                  ? 'bg-[#E6007E] text-white border-[#E6007E]'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'
                              }`}
                            >
                              {m.name} · {m.phone.slice(-4)}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="transfer-phone-input"
                          className="text-xs font-bold text-slate-700 block"
                        >
                          Recipient Mobile Number (10 digits)
                        </label>
                        <div className="flex items-center rounded-xl border border-slate-300 focus-within:border-[#E6007E] bg-slate-50 overflow-hidden">
                          <span className="px-3 text-xs font-mono font-bold text-slate-500 border-r border-slate-200 py-3">
                            +91
                          </span>
                          <input
                            id="transfer-phone-input"
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            value={transferPhone}
                            onChange={(e) =>
                              setTransferPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))
                            }
                            placeholder="Enter 10-digit mobile"
                            className="w-full px-3 py-3 text-sm font-mono font-semibold text-slate-900 bg-transparent focus:outline-none"
                            required
                          />
                        </div>
                        {transferPhone.length === 10 && transferPhone !== cleanCustomerPhone && (
                          <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                            <UserCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {recipientLookup.loading
                                ? 'Checking member...'
                                : recipientLookup.found
                                ? `Receiver: ${recipientLookup.name}`
                                : `New Member Wallet (+91 ${transferPhone})`}
                            </span>
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="transfer-amount-input"
                          className="text-xs font-bold text-slate-700 block"
                        >
                          SS Coins to Send (Balance: {currentCoins.toLocaleString()})
                        </label>
                        <input
                          id="transfer-amount-input"
                          type="number"
                          min={1}
                          max={Math.max(1, currentCoins)}
                          value={transferAmount}
                          onChange={(e) => setTransferAmount(e.target.value)}
                          placeholder="e.g. 100"
                          className="w-full px-3.5 py-3 rounded-xl border border-slate-300 focus:border-[#E6007E] bg-slate-50 text-sm font-mono font-bold text-slate-900 focus:outline-none"
                          required
                        />
                      </div>
                    </div>

                    {/* Quick Coin Amount Buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500 mr-1">
                        Quick Select:
                      </span>
                      {[50, 100, 250, 500].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setTransferAmount(String(preset))}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold font-mono tabular-nums cursor-pointer"
                        >
                          {preset} SS Coins
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="transfer-note-input"
                        className="text-xs font-bold text-slate-700 block"
                      >
                        Note (Optional)
                      </label>
                      <input
                        id="transfer-note-input"
                        type="text"
                        value={transferNote}
                        onChange={(e) => setTransferNote(e.target.value)}
                        placeholder="e.g. Family shopping SS Coins"
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-300 focus:border-[#E6007E] bg-slate-50 text-sm text-slate-900 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      id="btn-submit-transfer-coin"
                      className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-xl bg-[#E6007E] hover:bg-[#c8006e] text-white text-sm font-black flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {transferDestination === 'bill_to_win'
                          ? 'Send to Recipient Bill to Win'
                          : 'Send SS Coins Now'}
                      </span>
                    </button>
                  </div>
                )}
              </form>

              {/* Recent Transfers Preview right inside Transfer Tab */}
              {coinTransfers.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
                      Recent Transfers ({coinTransfers.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('history');
                        setHistoryFilter('transfers');
                      }}
                      className="text-xs font-bold text-[#E6007E] hover:underline cursor-pointer"
                    >
                      Full Transfer History →
                    </button>
                  </div>

                  <div className="space-y-2">
                    {coinTransfers.slice(0, 3).map((tr) => {
                      const isSender =
                        tr.fromPhone.replace(/[^0-9]/g, '').slice(-10) === cleanCustomerPhone;
                      const isSelfBtw =
                        tr.fromPhone === tr.toPhone && tr.destination === 'bill_to_win';
                      return (
                        <div
                          key={tr.id}
                          className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">
                              {isSelfBtw
                                ? 'My Wallet → My Bill to Win'
                                : isSender
                                ? `To: ${tr.toName} (+91 ${tr.toPhone})`
                                : `From: ${tr.fromName} (+91 ${tr.fromPhone})`}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {tr.destination === 'bill_to_win' ? 'Bill to Win' : 'SS Coin Wallet'} ·{' '}
                              {new Date(tr.createdAt).toLocaleString('en-IN')}
                            </p>
                          </div>
                          <span
                            className={`font-mono font-black tabular-nums shrink-0 ${
                              isSender ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {isSender ? '-' : '+'}
                            {tr.coins.toLocaleString()} SS Coins
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: REQUEST COIN */}
          {activeTab === 'request' && (
            <div className="space-y-6">
              <form onSubmit={handleRequestSubmit} className="space-y-5">
                <div className="space-y-1 border-b border-slate-100 pb-4">
                  <h2 className="text-lg font-black text-slate-900">Request SS Coin</h2>
                  <p className="text-xs text-slate-500">
                    Request SS Coins from another SS Super Market member and track incoming requests.
                  </p>
                </div>

                {requestSuccess && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{requestSuccess}</span>
                    </div>
                    {lastCreatedRequest && (
                      <a
                        href={`https://wa.me/91${lastCreatedRequest.toPhone}?text=${encodeURIComponent(
                          `வணக்கம்! SS Super Market Wallet (sssmart.in) மூலம் ${lastCreatedRequest.fromName} (+91 ${lastCreatedRequest.fromPhone}) உங்களிடம் ${lastCreatedRequest.amount} SS Coins கேட்டுள்ளார்.${lastCreatedRequest.note ? ` குறிப்பு: ${lastCreatedRequest.note}` : ''}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Notify on WhatsApp</span>
                      </a>
                    )}
                  </div>
                )}

                {requestError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{requestError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="request-phone-input"
                      className="text-xs font-bold text-slate-700 block"
                    >
                      Request From Mobile Number (10 digits)
                    </label>
                    <div className="flex items-center rounded-xl border border-slate-300 focus-within:border-slate-900 bg-slate-50 overflow-hidden">
                      <span className="px-3 text-xs font-mono font-bold text-slate-500 border-r border-slate-200 py-3">
                        +91
                      </span>
                      <input
                        id="request-phone-input"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={requestPhone}
                        onChange={(e) =>
                          setRequestPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))
                        }
                        placeholder="Enter 10-digit mobile"
                        className="w-full px-3 py-3 text-sm font-mono font-semibold text-slate-900 bg-transparent focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="request-amount-input"
                      className="text-xs font-bold text-slate-700 block"
                    >
                      SS Coins Requested
                    </label>
                    <input
                      id="request-amount-input"
                      type="number"
                      min={1}
                      value={requestAmount}
                      onChange={(e) => setRequestAmount(e.target.value)}
                      placeholder="e.g. 200"
                      className="w-full px-3.5 py-3 rounded-xl border border-slate-300 focus:border-slate-900 bg-slate-50 text-sm font-mono font-bold text-slate-900 focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="request-note-input"
                    className="text-xs font-bold text-slate-700 block"
                  >
                    Reason / Note (Optional)
                  </label>
                  <input
                    id="request-note-input"
                    type="text"
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    placeholder="e.g. Need SS Coins for cash voucher"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-300 focus:border-slate-900 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  id="btn-submit-request-coin"
                  className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-black flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  <span>Send SS Coin Request</span>
                </button>
              </form>

              {/* Incoming & Sent Requests */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                {/* Incoming */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
                    Incoming Requests ({incomingRequests.length})
                  </h3>
                  {incomingRequests.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500 text-center">
                      No incoming SS Coin requests yet.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {incomingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-black text-slate-900 truncate">
                                {req.fromName} (+91 {req.fromPhone})
                              </p>
                              {req.note && (
                                <p className="text-[11px] text-slate-600 mt-0.5">{req.note}</p>
                              )}
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                {new Date(req.createdAt).toLocaleString('en-IN')}
                              </p>
                            </div>
                            <span className="text-sm font-black font-mono text-[#E6007E] tabular-nums shrink-0">
                              {req.amount.toLocaleString()} SS Coins
                            </span>
                          </div>

                          {req.status === 'pending' ? (
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => handleRespondToRequest(req.id, 'accept')}
                                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Accept &amp; Send</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRespondToRequest(req.id, 'decline')}
                                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Decline</span>
                              </button>
                            </div>
                          ) : (
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                              Status: {req.status}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Sent */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
                    Sent Requests ({sentRequests.length})
                  </h3>
                  {sentRequests.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500 text-center">
                      No SS Coin requests sent yet.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {sentRequests.map((req) => (
                        <div
                          key={req.id}
                          className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-black text-slate-900 truncate">
                              To: +91 {req.toPhone}
                            </p>
                            {req.note && (
                              <p className="text-[11px] text-slate-600 truncate">{req.note}</p>
                            )}
                            <p className="text-[10px] text-slate-400">
                              {new Date(req.createdAt).toLocaleDateString('en-IN')} ·{' '}
                              <span
                                className={`font-bold uppercase ${
                                  req.status === 'accepted'
                                    ? 'text-emerald-700'
                                    : req.status === 'declined'
                                    ? 'text-rose-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {req.status}
                              </span>
                            </p>
                          </div>
                          <span className="text-xs font-black font-mono text-slate-900 tabular-nums shrink-0">
                            {req.amount.toLocaleString()} SS Coins
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: COIN HISTORY (STRUCTURED TRANSFER DETAILS + ALL TRANSACTIONS) */}
          {activeTab === 'history' && (
            <div className="space-y-5">
              {/* Summary KPIs */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="p-3 rounded-2xl bg-rose-50/70 border border-rose-200">
                  <span className="text-[11px] font-bold text-rose-800 block">Sent Coins</span>
                  <span className="text-base sm:text-lg font-black font-mono text-rose-700 tabular-nums">
                    {totalSentCoins.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                  <span className="text-[11px] font-bold text-emerald-800 block">
                    Received Coins
                  </span>
                  <span className="text-base sm:text-lg font-black font-mono text-emerald-700 tabular-nums">
                    {totalReceivedCoins.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-100 border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-600 block">Transfers</span>
                  <span className="text-base sm:text-lg font-black font-mono text-slate-900 tabular-nums">
                    {coinTransfers.length}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-black text-slate-900">SS Coin History</h2>
                  <p className="text-xs text-slate-500">
                    Detailed person-to-person transfer ledger, Bill to Win moves &amp; wallet activity.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'transfers', label: `Transfers (${coinTransfers.length})` },
                    { id: 'earn', label: 'Earned' },
                    { id: 'redeem', label: 'Sent & Claimed' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        setHistoryFilter(f.id as 'all' | 'transfers' | 'earn' | 'redeem')
                      }
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                        historyFilter === f.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {historyFilter === 'transfers' && (
                <div className="flex items-center gap-1.5">
                  {[
                    { id: 'all', label: 'All Transfers' },
                    { id: 'sent', label: 'Sent' },
                    { id: 'received', label: 'Received' }
                  ].map((dir) => (
                    <button
                      key={dir.id}
                      type="button"
                      onClick={() =>
                        setTransferDirectionFilter(dir.id as 'all' | 'sent' | 'received')
                      }
                      className={`min-h-[32px] px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition-colors ${
                        transferDirectionFilter === dir.id
                          ? 'bg-[#E6007E] text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {dir.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search by name, phone number, ref ID, bill number, or note..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              {historyFilter === 'transfers' ? (
                filteredTransfers.length === 0 ? (
                  <div className="py-10 text-center space-y-2 text-slate-500">
                    <Send className="w-9 h-9 mx-auto text-slate-300" />
                    <p className="text-sm font-bold text-slate-700">No Coin Transfers Found</p>
                    <p className="text-xs">
                      Transfer SS Coins to any member or to your Bill to Win progress to see detailed receipts here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                    {filteredTransfers.map((tr) => {
                      const isSender =
                        tr.fromPhone.replace(/[^0-9]/g, '').slice(-10) === cleanCustomerPhone;
                      const isSelfBtw =
                        tr.fromPhone === tr.toPhone && tr.destination === 'bill_to_win';
                      const channelLabel =
                        tr.channel === 'qr_scan'
                          ? 'QR Scan'
                          : tr.channel === 'coin_request'
                          ? 'Coin Request'
                          : tr.channel === 'self_bill_to_win'
                          ? 'Wallet → Bill to Win'
                          : 'Wallet Transfer';

                      return (
                        <div
                          key={tr.id}
                          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div
                                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                  isSender
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {isSender ? (
                                  <ArrowUpRight className="w-4 h-4" />
                                ) : (
                                  <ArrowDownLeft className="w-4 h-4" />
                                )}
                              </div>
                              <div className="min-w-0 space-y-0.5">
                                <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                                  {isSelfBtw
                                    ? 'My Wallet → My Bill to Win'
                                    : isSender
                                    ? `Sent to ${tr.toName}`
                                    : `Received from ${tr.fromName}`}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                  <span className="px-2 py-0.5 rounded-lg bg-slate-200 text-slate-800 font-bold">
                                    {tr.destination === 'bill_to_win'
                                      ? 'Bill to Win'
                                      : 'SS Coin Wallet'}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-600 font-semibold">
                                    {channelLabel}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <p
                                className={`text-sm sm:text-base font-black font-mono tabular-nums ${
                                  isSender ? 'text-rose-700' : 'text-emerald-700'
                                }`}
                              >
                                {isSender ? '-' : '+'}
                                {tr.coins.toLocaleString()} SS Coins
                              </p>
                              <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                                ≈ ₹{((tr.coins / 1000) * 100).toFixed(2)}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] bg-white p-3 rounded-xl border border-slate-200/80">
                            <div>
                              <span className="text-slate-500">From: </span>
                              <strong className="text-slate-900">{tr.fromName}</strong>{' '}
                              <span className="font-mono text-slate-600">(+91 {tr.fromPhone})</span>
                            </div>
                            <div>
                              <span className="text-slate-500">To: </span>
                              <strong className="text-slate-900">
                                {isSelfBtw ? 'Bill to Win Level Progress' : tr.toName}
                              </strong>{' '}
                              {!isSelfBtw && (
                                <span className="font-mono text-slate-600">(+91 {tr.toPhone})</span>
                              )}
                            </div>
                            <div>
                              <span className="text-slate-500">Ref ID: </span>
                              <span className="font-mono font-bold text-slate-800">{tr.id}</span>
                            </div>
                            <div>
                              <span className="text-slate-500">Date &amp; Time: </span>
                              <span className="text-slate-800">
                                {new Date(tr.createdAt).toLocaleString('en-IN')}
                              </span>
                            </div>
                            {tr.note && (
                              <div className="sm:col-span-2">
                                <span className="text-slate-500">Note: </span>
                                <span className="text-slate-800">{tr.note}</span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyTransferRef(tr.id)}
                              className="min-h-[34px] px-3 py-1 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              {copiedRefId === tr.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedRefId === tr.id ? 'Copied Ref' : 'Copy Ref ID'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleShareTransferWhatsApp(tr)}
                              className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Share Receipt</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : filteredTransactions.length === 0 ? (
                <div className="py-10 text-center space-y-2 text-slate-500">
                  <Coins className="w-9 h-9 mx-auto text-slate-300" />
                  <p className="text-sm font-bold text-slate-700">No SS Coin transactions found</p>
                  <p className="text-xs">
                    Submit a bill in Bill to Claim Coin or transfer SS Coins to see history here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                  {filteredTransactions.map((txn) => {
                    const isCredit = txn.type === 'earn' || txn.points > 0;
                    const displayCoins = Math.abs(txn.points);
                    return (
                      <div
                        key={txn.id}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                isCredit
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {isCredit ? (
                                <ArrowDownLeft className="w-4 h-4" />
                              ) : (
                                <ArrowUpRight className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-slate-900">
                                {txn.description}
                              </p>
                              <p className="text-[11px] text-slate-500 flex items-center gap-1 flex-wrap">
                                <Clock className="w-3 h-3 shrink-0" />
                                <span>{new Date(txn.date).toLocaleString('en-IN')}</span>
                                {txn.transferId && (
                                  <span className="font-mono text-[10px] text-slate-600">
                                    · {txn.transferId}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p
                              className={`text-sm font-black font-mono tabular-nums ${
                                isCredit ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {isCredit ? '+' : '-'}
                              {displayCoins.toLocaleString()} SS Coins
                            </p>
                            {(txn.cashEquivalent || 0) > 0 && (
                              <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                                ≈ ₹{(txn.cashEquivalent || 0).toFixed(0)}
                              </p>
                            )}
                          </div>
                        </div>

                        {txn.counterpartyPhone && (
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 pl-12">
                            <span>
                              {txn.direction === 'sent' ? 'To:' : 'From:'}{' '}
                              <strong className="text-slate-900">
                                {txn.counterpartyName || `Member ${txn.counterpartyPhone.slice(-4)}`}
                              </strong>{' '}
                              <span className="font-mono">(+91 {txn.counterpartyPhone})</span>
                            </span>
                            {txn.destination && (
                              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-semibold text-slate-700">
                                {txn.destination === 'bill_to_win' ? 'Bill to Win' : 'Wallet'}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: BILL TO CLAIM COIN */}
          {activeTab === 'bill_to_claim' && (
            <div className="space-y-6">
              <form onSubmit={handleBillToClaimSubmit} className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-black text-slate-900">Bill to Claim SS Coin</h2>
                    <p className="text-xs text-slate-500">
                      100 Rs = 1 SS Coin · 1,000 SS Coins = ₹100 Cash · Bill No {activeMinBill}+ only
                    </p>
                  </div>
                  <div className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl shrink-0">
                    One Bill · One Time
                  </div>
                </div>

                {billSuccess && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{billSuccess}</span>
                  </div>
                )}

                {billError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{billError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="wallet-bill-date"
                      className="text-xs font-bold text-slate-700 block"
                    >
                      Bill Date
                    </label>
                    <input
                      id="wallet-bill-date"
                      type="date"
                      value={billDate}
                      onChange={(e) => setBillDate(e.target.value)}
                      className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="wallet-bill-number"
                      className="text-xs font-bold text-slate-700 block"
                    >
                      Bill Number ({activeMinBill}+)
                    </label>
                    <input
                      id="wallet-bill-number"
                      type="text"
                      value={billNumber}
                      onChange={(e) => setBillNumber(e.target.value.toUpperCase())}
                      placeholder={`e.g. ${activeMinBill}`}
                      className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
                      required
                    />
                    {isVerifyingBill && (
                      <p className="text-[11px] text-slate-500">Verifying bill number...</p>
                    )}
                    {activeBillLockError && (
                      <p className="text-[11px] font-semibold text-rose-600">
                        {activeBillLockError}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="wallet-bill-amount"
                      className="text-xs font-bold text-slate-700 block"
                    >
                      Bill Amount (Min ₹100)
                    </label>
                    <input
                      id="wallet-bill-amount"
                      type="number"
                      min={100}
                      step="1"
                      value={billAmount}
                      onChange={(e) => setBillAmount(e.target.value)}
                      placeholder="e.g. 1500"
                      className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
                      required
                    />
                  </div>
                </div>

                {/* Live SS Coin Reward Preview + Payment Method */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-slate-700 block">Payment Method</span>
                    <div className="grid grid-cols-2 gap-2">
                      {(['cash', 'card'] as const).map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`min-h-[44px] rounded-xl border text-xs font-black uppercase tracking-wider cursor-pointer transition-colors ${
                            paymentMethod === method
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {method === 'cash' ? 'Cash / UPI' : 'Card'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-900">SS Coins to Credit:</span>
                    <span className="text-lg font-black font-mono text-[#E6007E] tabular-nums">
                      +{previewClaimCoins.toLocaleString()} SS Coins
                    </span>
                  </div>
                </div>

                {/* Optional Bill Photo Upload */}
                <div className="space-y-2">
                  <input
                    ref={billFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleBillPhotoChange}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => billFileInputRef.current?.click()}
                      disabled={isProcessingPhoto}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <span>
                        {isProcessingPhoto
                          ? 'Compressing Photo...'
                          : billPhotoDataUrl
                          ? 'Change Bill Photo'
                          : 'Attach Bill Photo (Optional)'}
                      </span>
                    </button>
                    {billPhotoDataUrl && (
                      <div className="flex items-center gap-2">
                        <img
                          src={billPhotoDataUrl}
                          alt="Bill preview"
                          className="w-10 h-10 rounded-lg object-cover border border-slate-300"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setBillPhotoDataUrl(undefined);
                            setBillPhotoName(undefined);
                          }}
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                          aria-label="Remove bill photo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  id="btn-submit-bill-claim-coin"
                  disabled={Boolean(activeBillLockError) || isVerifyingBill}
                  className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 text-white text-sm font-black flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Receipt className="w-4 h-4" />
                  <span>Claim SS Coins from Bill</span>
                </button>
              </form>

              {/* Previously Claimed Bills */}
              {earnedBills.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
                    Your Claimed Bills ({earnedBills.length})
                  </h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {earnedBills.map((b) => (
                      <div
                        key={b.id}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-mono font-bold text-slate-900">
                            Bill #{b.billNumber} · ₹{b.billAmount.toLocaleString('en-IN')}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {b.billDate} · {b.paymentMethod.toUpperCase()}
                          </p>
                        </div>
                        <span className="font-mono font-black text-emerald-700 tabular-nums shrink-0">
                          +{b.pointsEarned.toLocaleString()} SS Coins
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
