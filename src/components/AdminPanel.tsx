import React, { useState, useMemo, useEffect } from 'react';
import { RedeemedBill, CustomerAccount, CashVoucher, FreeNapkinClaim, NapkinOrderStatus } from '../types';
import {
  getRedeemedBills,
  updateRedeemedBillClaimStatus,
  deleteRedeemedBill,
  clearRedeemedBills,
  exportBillsToCSV,
  exportSubscribersToCSV,
  getWhatsAppSubscribers,
  deleteWhatsAppSubscriber,
  PRIZE_TIERS,
  WhatsAppSubscriber,
  getCustomerAccounts,
  deleteCustomerAccount,
  exportCustomersToCSV,
  setCurrentCustomer,
  getCashVouchers,
  useCashVoucher,
  getEarnedBills,
  getFreeNapkinClaims,
  updateNapkinClaimStatus,
  getMonthlyNapkinStats,
  getCustomerNameForPhone,
  updateRedeemedBillCustomerName,
  getPushSubscribers
} from '../utils/prizeEngine';
import { EarnedBillRecord, PushSubscriber } from '../types';
import { AdminUser, AdminModulePermission } from '../types';
import { hasPermission, ADMIN_ROLES } from '../utils/adminUsers';
import { soundEffects } from '../utils/audioEffects';
import { SSLogo } from './SSLogo';
import { AdminSlideshowManager } from './AdminSlideshowManager';
import { AdminNotificationsManager } from './AdminNotificationsManager';
import { AdminWhatsAppModal } from './AdminWhatsAppModal';
import { StaffHubManager } from './staff/StaffHubManager';
import { AdminWeeklyReportModal } from './admin/AdminWeeklyReportModal';
import { PaymentGatewayEditorModal } from './payment/PaymentGatewayEditorModal';
import { PaymentGatewayModal } from './payment/PaymentGatewayModal';
import {
  getPaymentGatewayConfig,
  savePaymentGatewayConfig,
  getDynamicPaymentQrUrl,
  PAYMENT_GATEWAY_CHANGE_EVENT
} from '../utils/paymentGateway';
import { PaymentGatewayConfig } from '../types';
import { ScratchPrizeManager } from './admin/ScratchPrizeManager';
import { AdminDailyReportPanel } from './admin/AdminDailyReportPanel';
import {
  EnrichedPushSubscriber,
  RemoteCustomerWallet,
  exportUniqueUsersToCSV,
  fetchAllCustomerWalletsFromFirestore,
  fetchAllPushSubscribersFromFirestore,
  mergeUniquePushSubscribers,
  mergeUniqueUserAccounts,
  normalizePhone10
} from '../utils/adminDirectoryAndPushSync';
import {
  Search,
  Download,
  Trash2,
  CheckCircle2,
  Clock,
  Gift,
  Phone,
  ArrowLeft,
  Filter,
  IndianRupee,
  ShoppingBag,
  Store,
  Layers,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Copy,
  ExternalLink,
  PlusCircle,
  RefreshCw,
  Eye,
  Lock,
  MessageCircle,
  User,
  KeyRound,
  Coins,
  Truck,
  FileSpreadsheet,
  Heart,
  Globe,
  Sliders,
  Bell,
  Calendar,
  Edit2,
  Check,
  ArrowUpDown,
  CreditCard,
  Hash
} from 'lucide-react';

interface AdminPanelProps {
  currentAdminUser?: AdminUser | null;
  onBackToScratch: () => void;
  onRefreshData: () => void;
  onLogout?: () => void;
  onAccessCustomer?: (account: CustomerAccount) => void;
}

export type AdminTab =
  | 'daily'
  | 'bills'
  | 'slideshow'
  | 'notifications'
  | 'customers'
  | 'lookup'
  | 'prizes'
  | 'subscribers'
  | 'napkins'
  | 'domain'
  | 'staff'
  | 'payment';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  currentAdminUser,
  onBackToScratch,
  onRefreshData,
  onLogout,
  onAccessCustomer
}) => {
  // Permission validator
  const canAccess = (perm: AdminModulePermission): boolean => {
    if (!currentAdminUser) return true; // Default fallback has full access
    return hasPermission(currentAdminUser, perm);
  };

  // Determine initial active tab based on user permissions
  const getInitialTab = (): AdminTab => {
    if (!currentAdminUser) return 'daily';
    if (
      !currentAdminUser.isSuperAdmin &&
      currentAdminUser.role !== 'super_admin' &&
      currentAdminUser.username?.toLowerCase() !== 'admin'
    ) {
      return 'daily';
    }
    const checkOrder: { tab: AdminTab; perm: AdminModulePermission }[] = [
      { tab: 'daily', perm: 'bills' },
      { tab: 'bills', perm: 'bills' },
      { tab: 'lookup', perm: 'bills' },
      { tab: 'prizes', perm: 'bills' },
      { tab: 'staff', perm: 'staff' },
      { tab: 'customers', perm: 'customers' },
      { tab: 'slideshow', perm: 'slideshow' },
      { tab: 'notifications', perm: 'notifications' },
      { tab: 'subscribers', perm: 'subscribers' },
      { tab: 'napkins', perm: 'napkins' },
      { tab: 'domain', perm: 'domain' }
    ];
    for (const item of checkOrder) {
      if (hasPermission(currentAdminUser, item.perm)) return item.tab;
    }
    return 'daily';
  };

  const [activeTab, setActiveTab] = useState<AdminTab>(getInitialTab);
  const [paymentConfig, setPaymentConfig] = useState<PaymentGatewayConfig>(() => getPaymentGatewayConfig());
  const [isPaymentEditorOpen, setIsPaymentEditorOpen] = useState(false);
  const [isPaymentSimOpen, setIsPaymentSimOpen] = useState(false);

  // Sync payment config changes
  useEffect(() => {
    const handleConfigChange = (e: any) => {
      setPaymentConfig(e.detail || getPaymentGatewayConfig());
    };
    window.addEventListener(PAYMENT_GATEWAY_CHANGE_EVENT, handleConfigChange);
    return () => window.removeEventListener(PAYMENT_GATEWAY_CHANGE_EVENT, handleConfigChange);
  }, []);

  const [bills, setBills] = useState<RedeemedBill[]>(() => getRedeemedBills());
  const [subscribers, setSubscribers] = useState<WhatsAppSubscriber[]>(() => getWhatsAppSubscribers());
  const [pushSubscribers, setPushSubscribers] = useState<PushSubscriber[]>(() => getPushSubscribers());
  const [customers, setCustomers] = useState<CustomerAccount[]>(() => getCustomerAccounts());
  const [cashVouchers, setCashVouchers] = useState<CashVoucher[]>(() => getCashVouchers());
  const [earnedBills, setEarnedBills] = useState<EarnedBillRecord[]>(() => getEarnedBills());
  const [napkinClaims, setNapkinClaims] = useState<FreeNapkinClaim[]>(() => getFreeNapkinClaims());
  const [isWeeklyReportModalOpen, setIsWeeklyReportModalOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [userAccountFilter, setUserAccountFilter] = useState<'all' | 'push_allowed' | 'scratched'>('all');
  const [remoteWallets, setRemoteWallets] = useState<RemoteCustomerWallet[]>([]);
  const [remotePushSubs, setRemotePushSubs] = useState<EnrichedPushSubscriber[]>([]);
  const [isSyncingDirectory, setIsSyncingDirectory] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'claimed' | 'pending'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | 'week' | 'month'>('all');
  const [dateSortOrder, setDateSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [lookupQuery, setLookupQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const syncRemoteDirectory = async () => {
    setIsSyncingDirectory(true);
    try {
      const [wallets, fsPushSubs, serverPushSubs] = await Promise.all([
        fetchAllCustomerWalletsFromFirestore().catch(() => []),
        fetchAllPushSubscribersFromFirestore().catch(() => []),
        fetch('/api/push-subscribers').then((r) => (r.ok ? r.json() : [])).catch(() => [])
      ]);
      setRemoteWallets(wallets);

      const mappedServerPush: EnrichedPushSubscriber[] = Array.isArray(serverPushSubs)
        ? serverPushSubs.map((s: any) => ({
            id: s.id,
            phone: normalizePhone10(s.phone) || undefined,
            customerName: s.customerName || (s.phone ? 'SS Member' : 'Web Visitor'),
            source: s.source || 'customer_auto_on',
            permission: s.permission || 'granted',
            status: s.status || 'active',
            optedInAt: s.optedInAt || new Date().toISOString(),
            lastActiveAt: s.lastActiveAt || new Date().toISOString(),
            deviceInfo: s.deviceInfo || 'Mobile / Web',
            hasWebPush: Boolean(s.hasWebPush || s.pushSubscription?.endpoint),
            browserPermission: 'granted',
            autoApproved: true
          }))
        : [];

      const { subscribers: mergedSubs } = mergeUniquePushSubscribers(
        [mappedServerPush, fsPushSubs, getPushSubscribers() as EnrichedPushSubscriber[]],
        getCustomerAccounts()
      );
      setRemotePushSubs(mergedSubs);
    } finally {
      setIsSyncingDirectory(false);
    }
  };

  // Sync push subscribers & cross-device wallets dynamically
  React.useEffect(() => {
    syncRemoteDirectory();
    const handlePushSubChanged = () => {
      setPushSubscribers(getPushSubscribers());
      syncRemoteDirectory();
    };
    window.addEventListener('ss_push_subscribers_changed', handlePushSubChanged);
    return () => window.removeEventListener('ss_push_subscribers_changed', handlePushSubChanged);
  }, []);

  // Live Push Alert State (Real-time push)
  const [liveStaffAlert, setLiveStaffAlert] = useState<{
    id: string;
    title: string;
    message: string;
    time: string;
  } | null>(null);

  // Sync push subscribers dynamically via Server SSE
  React.useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/notifications/stream');
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data && (data.type === 'push_subscriber_new' || data.type === 'push_subscriber_approved')) {
            soundEffects.playNotificationChime();
            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
              navigator.vibrate([150, 80, 150]);
            }
            setPushSubscribers(getPushSubscribers());
            window.dispatchEvent(new CustomEvent('ss_push_subscribers_changed'));
            setLiveStaffAlert({
              id: data.id || String(Date.now()),
              title: data.title || '🔔 புதிய புஷ் அனுமதி! (Real-time)',
              message: data.message || 'வாடிக்கையாளர் புஷ் நோட்டிபிகேஷன் அனுமதித்துள்ளார்.',
              time: 'Just now'
            });
          }
        } catch {}
      };
    } catch {}

    return () => {
      if (eventSource) eventSource.close();
    };
  }, []);

  // Editing customer name inline
  const [editingBillNumber, setEditingBillNumber] = useState<string | null>(null);
  const [editingNameValue, setEditingNameValue] = useState('');

  // WhatsApp Direct Message Modal State
  const [whatsAppModal, setWhatsAppModal] = useState<{
    isOpen: boolean;
    customerName: string;
    customerPhone: string;
    billNumber: string;
    prizeName: string;
  }>({
    isOpen: false,
    customerName: '',
    customerPhone: '',
    billNumber: '',
    prizeName: ''
  });

  const refreshLocalData = () => {
    const freshBills = getRedeemedBills();
    setBills(freshBills);
    setSubscribers(getWhatsAppSubscribers());
    setPushSubscribers(getPushSubscribers());
    setCustomers(getCustomerAccounts());
    setCashVouchers(getCashVouchers());
    setEarnedBills(getEarnedBills());
    setNapkinClaims(getFreeNapkinClaims());
    syncRemoteDirectory();
    onRefreshData();
  };

  const handleStartEditCustomerName = (bill: RedeemedBill) => {
    const currentName = bill.customerName || getCustomerNameForPhone(bill.customerPhone) || '';
    setEditingBillNumber(bill.billNumber);
    setEditingNameValue(currentName);
  };

  const handleSaveCustomerName = (billNumber: string) => {
    updateRedeemedBillCustomerName(billNumber, editingNameValue);
    setEditingBillNumber(null);
    setEditingNameValue('');
    refreshLocalData();
  };

  const handleOpenWhatsAppModal = (
    phone: string,
    name?: string,
    billNumber?: string,
    prizeName?: string
  ) => {
    setWhatsAppModal({
      isOpen: true,
      customerName: name || '',
      customerPhone: phone,
      billNumber: billNumber || '',
      prizeName: prizeName || ''
    });
  };

  // Metrics
  const totalBills = bills.length;
  const totalTurnover = bills.reduce((acc, b) => acc + (b.billAmount || 0), 0);
  const claimedCount = bills.filter((b) => b.claimed).length;
  const pendingCount = totalBills - claimedCount;
  const avgBillAmount = totalBills > 0 ? Math.round(totalTurnover / totalBills) : 0;

  // Filtered and Date-Sorted bills
  const filteredBills = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 86400000;
    const startOfWeek = now.getTime() - 7 * 86400000;
    const startOfMonth = now.getTime() - 30 * 86400000;

    const list = bills.filter((bill) => {
      const q = searchQuery.toLowerCase();
      const customerName = bill.customerName || getCustomerNameForPhone(bill.customerPhone) || '';
      const matchesSearch =
        bill.billNumber.toLowerCase().includes(q) ||
        bill.prize.name.toLowerCase().includes(q) ||
        bill.billAmount.toString().includes(q) ||
        customerName.toLowerCase().includes(q) ||
        (bill.customerPhone && bill.customerPhone.includes(q));

      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'claimed'
          ? bill.claimed
          : !bill.claimed;

      const billTime = new Date(bill.redeemedAt).getTime();
      let matchesDate = true;
      if (dateFilter === 'today') {
        matchesDate = billTime >= startOfToday;
      } else if (dateFilter === 'yesterday') {
        matchesDate = billTime >= startOfYesterday && billTime < startOfToday;
      } else if (dateFilter === 'week') {
        matchesDate = billTime >= startOfWeek;
      } else if (dateFilter === 'month') {
        matchesDate = billTime >= startOfMonth;
      }

      return matchesSearch && matchesStatus && matchesDate;
    });

    return list.sort((a, b) => {
      const tA = new Date(a.redeemedAt).getTime();
      const tB = new Date(b.redeemedAt).getTime();
      return dateSortOrder === 'newest' ? tB - tA : tA - tB;
    });
  }, [bills, searchQuery, statusFilter, dateFilter, dateSortOrder]);

  // Lookup target for scratch bills
  const lookupResult = useMemo(() => {
    if (!lookupQuery.trim()) return null;
    const clean = lookupQuery.trim().toUpperCase().replace(/^SS-/, '');
    const cleanPhone = lookupQuery.replace(/[^0-9]/g, '');
    return (
      bills.find(
        (b) =>
          b.billNumber.toUpperCase() === clean ||
          `SS-${b.billNumber.toUpperCase()}`.includes(clean) ||
          b.billNumber.toUpperCase().includes(clean) ||
          (cleanPhone.length >= 4 && b.customerPhone && b.customerPhone.includes(cleanPhone))
      ) || null
    );
  }, [bills, lookupQuery]);

  // Lookup target for cash vouchers (e.g. SS-CASH-5-ABCD)
  const cashLookupResult = useMemo(() => {
    if (!lookupQuery.trim()) return null;
    const clean = lookupQuery.trim().toUpperCase();
    return (
      cashVouchers.find(
        (v) =>
          v.code.toUpperCase() === clean ||
          v.code.toUpperCase().includes(clean) ||
          (clean.length >= 4 && v.customerPhone && v.customerPhone.includes(clean))
      ) || null
    );
  }, [cashVouchers, lookupQuery]);

  // Earned Bill lookup by Bill Number
  const earnedBillLookupResult = useMemo(() => {
    if (!lookupQuery.trim()) return null;
    const clean = lookupQuery.trim().toUpperCase();
    return (
      earnedBills.find(
        (eb) =>
          eb.billNumber.toUpperCase() === clean ||
          eb.billNumber.toUpperCase().includes(clean) ||
          (clean.length >= 4 && eb.customerPhone && eb.customerPhone.includes(clean))
      ) || null
    );
  }, [earnedBills, lookupQuery]);

  // Prize win statistics
  const prizeWinStats = useMemo(() => {
    const counts: Record<string, number> = {};
    bills.forEach((b) => {
      counts[b.prize.name] = (counts[b.prize.name] || 0) + 1;
    });
    return counts;
  }, [bills]);

  // Deduplicated push subscribers (one entry per phone number)
  const uniquePushSubscribers = useMemo(() => {
    if (remotePushSubs.length > 0) return remotePushSubs;
    return mergeUniquePushSubscribers([pushSubscribers as EnrichedPushSubscriber[]], customers).subscribers;
  }, [remotePushSubs, pushSubscribers, customers]);

  // Strictly unique User Accounts (one row per 10-digit phone number across local + Firestore + bills + push)
  const uniqueUsersResult = useMemo(() => {
    return mergeUniqueUserAccounts({
      localAccounts: customers,
      remoteWallets,
      bills,
      pushSubscribers: uniquePushSubscribers
    });
  }, [customers, remoteWallets, bills, uniquePushSubscribers]);

  const uniqueUsers = uniqueUsersResult.users;

  // Filtered unique User Accounts
  const filteredUniqueUsers = useMemo(() => {
    const q = customerSearchQuery.trim().toLowerCase();
    return uniqueUsers.filter((u) => {
      if (userAccountFilter === 'push_allowed' && !u.pushAllowed) return false;
      if (userAccountFilter === 'scratched' && u.billCount === 0) return false;
      if (!q) return true;
      return (
        u.phone.includes(q) ||
        u.name.toLowerCase().includes(q) ||
        (u.password && u.password.toLowerCase().includes(q)) ||
        (u.area && u.area.toLowerCase().includes(q))
      );
    });
  }, [uniqueUsers, customerSearchQuery, userAccountFilter]);

  const handleDeleteCustomerAccount = (phone: string) => {
    if (confirm(`Delete customer account +91 ${phone}? This will remove login access.`)) {
      deleteCustomerAccount(phone);
      refreshLocalData();
    }
  };

  const handleExportCustomersCSV = () => {
    exportCustomersToCSV(customers);
  };

  const handleImpersonateCustomer = (c: CustomerAccount) => {
    setCurrentCustomer(c);
    if (onAccessCustomer) {
      onAccessCustomer(c);
    } else {
      onBackToScratch();
    }
  };


  const handleToggleClaimStatus = (billNumber: string, currentStatus: boolean) => {
    updateRedeemedBillClaimStatus(billNumber, !currentStatus);
    refreshLocalData();
  };

  const handleDeleteBill = (billNumber: string) => {
    if (confirm(`Re-enable bill ${billNumber}? This will remove it from redeemed records and allow scratching again.`)) {
      deleteRedeemedBill(billNumber);
      refreshLocalData();
    }
  };

  const handleClearAll = () => {
    if (confirm('Are you sure you want to clear ALL redeemed records? This cannot be undone.')) {
      clearRedeemedBills();
      refreshLocalData();
    }
  };

  const handleDeleteSubscriber = (phone: string) => {
    if (confirm(`Remove ${phone} from subscriber list?`)) {
      deleteWhatsAppSubscriber(phone);
      refreshLocalData();
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleMarkCashVoucherUsed = (code: string) => {
    const res = useCashVoucher(code);
    if (res.success) {
      refreshLocalData();
    } else {
      alert(res.error || 'Failed to update cash voucher');
    }
  };

  const handleSeedDemo = () => {
    // Adds a quick demo bill for cashier testing
    const randomId = Math.floor(10000 + Math.random() * 90000);
    const demoAmount = [350, 750, 1200, 1850][Math.floor(Math.random() * 4)];
    const mockRecord: RedeemedBill = {
      billNumber: `SS-${randomId}`,
      billAmount: demoAmount,
      redeemedAt: new Date().toISOString(),
      claimed: Math.random() > 0.5,
      prize: {
        id: `demo-${randomId}`,
        name: demoAmount >= 1500 ? 'Gulab Jamun Set' : demoAmount >= 1000 ? 'Raski 500ml Cool Drink + Swistik 50g Ghee' : demoAmount >= 501 ? 'Swistik Ghee 50g' : 'Campa Cool Drink',
        category: 'Demo',
        description: 'Test gift entry',
        tag: `Tier: ₹${demoAmount}`,
        minAmount: 200,
        maxAmount: 2000,
        iconName: 'Gift'
      }
    };
    const current = getRedeemedBills();
    current.unshift(mockRecord);
    localStorage.setItem('ss_super_market_redeemed_bills_v1', JSON.stringify(current));
    refreshLocalData();
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      {/* Top Admin Header Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-5 sm:p-6 rounded-[2rem] border border-slate-200 shadow-sm gap-4">
        <div className="flex items-center gap-3.5">
          <SSLogo size="sm" className="p-1 bg-slate-50 rounded-2xl border border-slate-100 shrink-0" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                SS Super Market Admin
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-fuchsia-100 text-fuchsia-800">
                Store Console
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Cashier bill verification, prize redemption tracking & customer analytics
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-end flex-wrap">
          {/* Weekly Excel Report Automation Button */}
          <button
            type="button"
            id="btn-admin-weekly-report-top"
            onClick={() => setIsWeeklyReportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black text-emerald-950 bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-300 hover:from-emerald-300 hover:to-teal-200 border border-emerald-500/40 shadow-xs transition-all cursor-pointer active:scale-95"
            title="Weekly 1-Time Excel Report Update (வாராந்திர அறிக்கை)"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-900" />
            <span>Weekly Excel Report</span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-emerald-950 text-emerald-200 font-mono">
              Auto Weekly
            </span>
          </button>

          <button
            type="button"
            onClick={handleSeedDemo}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-fuchsia-700 bg-fuchsia-50 hover:bg-fuchsia-100 border border-fuchsia-200 transition-colors cursor-pointer"
            title="Create a test redemption for checkout testing"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add Test Record</span>
          </button>

          <button
            type="button"
            onClick={onBackToScratch}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 shadow-sm shadow-fuchsia-200 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Customer Scratch Mode</span>
          </button>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors cursor-pointer"
              title="Lock Admin Console"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lock Console</span>
            </button>
          )}
        </div>
      </div>

      {/* Staff Session Strip */}
      <div className="bg-slate-900 text-white p-4 sm:p-5 rounded-2xl border border-slate-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-black text-xs border border-indigo-500/30 shrink-0">
            {currentAdminUser ? currentAdminUser.fullName.charAt(0).toUpperCase() : 'A'}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black text-white">
                {currentAdminUser ? currentAdminUser.fullName : 'Master Administrator'}
              </span>
              <span className="font-mono text-[10px] text-slate-400 font-bold">
                @{currentAdminUser ? currentAdminUser.username : 'admin'}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-black border ${
                  currentAdminUser?.role === 'super_admin' || !currentAdminUser
                    ? 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30'
                    : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                }`}
              >
                {currentAdminUser
                  ? ADMIN_ROLES.find((r) => r.role === currentAdminUser.role)?.name || currentAdminUser.role
                  : 'Super Admin'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {currentAdminUser?.isSuperAdmin || !currentAdminUser
                ? 'Full Root Access (அனைத்து பகுதிகளுக்கும் அனுமதி உண்டு)'
                : `Authorized for ${currentAdminUser.permissions?.length || 0} module(s)`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-rose-400" />
              <span>Switch User</span>
            </button>
          )}
        </div>
      </div>



      {/* 5 Bento Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6">
        {/* Metric 1 */}
        <div className="bg-white p-5 sm:p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Total Scratches</span>
            <div className="w-9 h-9 rounded-xl bg-fuchsia-50 text-fuchsia-600 flex items-center justify-center">
              <Gift className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900">{totalBills}</h3>
            <p className="text-xs text-slate-500 mt-1">Unique bills redeemed</p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white p-5 sm:p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Store Turnover</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900">₹{totalTurnover.toLocaleString()}</h3>
            <p className="text-xs text-slate-500 mt-1">Avg ₹{avgBillAmount} per bill</p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white p-5 sm:p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Gifts Handed Over</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl sm:text-3xl font-black text-emerald-700">{claimedCount}</h3>
            <p className="text-xs text-slate-500 mt-1">
              {pendingCount > 0 ? (
                <span className="text-amber-600 font-semibold">{pendingCount} pending at counter</span>
              ) : (
                'All prizes claimed'
              )}
            </p>
          </div>
        </div>

        {/* Metric 4: Push Notification Allowed Count */}
        <div className="bg-white p-5 sm:p-6 rounded-[2rem] border border-amber-200 shadow-sm flex flex-col justify-between bg-gradient-to-b from-white to-amber-50/30">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Push Allowed</span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl sm:text-3xl font-black text-amber-900">{uniquePushSubscribers.length}</h3>
              <span className="text-[11px] font-bold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-full border border-amber-300">
                Allow கொடுத்தவர்கள்
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Instant browser &amp; mobile alerts</p>
          </div>
        </div>

        {/* Metric 5 */}
        <div className="bg-white p-5 sm:p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">WhatsApp VIPs</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900">{subscribers.length}</h3>
            <p className="text-xs text-slate-500 mt-1">Customers opted-in for offers</p>
          </div>
        </div>

      </div>

      {/* Bento Navigation Tabs */}
      <div className="bg-white p-2 sm:p-3 rounded-[1.5rem] border border-slate-200 shadow-sm flex flex-wrap gap-2">
        {canAccess('bills') && (
          <button
            type="button"
            onClick={() => setActiveTab('daily')}
            className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'daily'
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Hash className="w-4 h-4" />
            <span>Daily Report &amp; Bill #</span>
          </button>
        )}

        {canAccess('bills') && (
          <button
            type="button"
            onClick={() => setActiveTab('bills')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'bills'
                ? 'bg-fuchsia-600 text-white shadow-sm shadow-fuchsia-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Redeemed Bills ({totalBills})</span>
          </button>
        )}

        {canAccess('bills') && (
          <button
            type="button"
            onClick={() => setActiveTab('lookup')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'lookup'
                ? 'bg-fuchsia-600 text-white shadow-sm shadow-fuchsia-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Counter Bill Verifier</span>
          </button>
        )}



        {canAccess('slideshow') && (
          <button
            type="button"
            onClick={() => setActiveTab('slideshow')}
            className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'slideshow'
                ? 'bg-purple-600 text-white shadow-sm shadow-purple-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Offer Panel Edit (ஆஃபர் பேனல்)</span>
          </button>
        )}

        {canAccess('notifications') && (
          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'notifications'
                ? 'bg-fuchsia-600 text-white shadow-sm shadow-fuchsia-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Bell className="w-4 h-4 text-amber-500" />
            <span>Push Notifications ({uniquePushSubscribers.length} Allowed)</span>
          </button>
        )}

        {canAccess('customers') && (
          <button
            type="button"
            onClick={() => setActiveTab('customers')}
            className={`flex-1 min-w-[150px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'customers'
                ? 'bg-fuchsia-600 text-white shadow-sm shadow-fuchsia-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <User className="w-4 h-4" />
            <span>User Accounts ({uniqueUsers.length} Unique)</span>
          </button>
        )}

        {canAccess('bills') && (
          <button
            type="button"
            onClick={() => setActiveTab('prizes')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'prizes'
                ? 'bg-fuchsia-600 text-white shadow-sm shadow-fuchsia-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Gift className="w-4 h-4" />
            <span>Scratch Prizes &amp; Quotas (பரிசுகள்)</span>
          </button>
        )}

        {canAccess('subscribers') && (
          <button
            type="button"
            onClick={() => setActiveTab('subscribers')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'subscribers'
                ? 'bg-fuchsia-600 text-white shadow-sm shadow-fuchsia-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Phone className="w-4 h-4" />
            <span>WhatsApp Subscribers ({subscribers.length})</span>
          </button>
        )}

        {canAccess('napkins') && (
          <button
            type="button"
            onClick={() => setActiveTab('napkins')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'napkins'
                ? 'bg-rose-600 text-white shadow-sm shadow-rose-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Heart className="w-4 h-4 text-rose-400" />
            <span>Free Napkins Care ({napkinClaims.length})</span>
          </button>
        )}

        {canAccess('domain') && (
          <button
            type="button"
            onClick={() => setActiveTab('domain')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'domain'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Globe className="w-4 h-4 text-blue-400" />
            <span>Domain Link (sssmart.in)</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab('payment')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'payment'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-200'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-4 h-4 text-blue-500" />
          <span>Payment Gateway</span>
          {paymentConfig.testMode && (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
          )}
        </button>
      </div>

      {/* TAB 0: Daily Starting Bill Number & Daily Reports */}
      {activeTab === 'daily' && canAccess('bills') && (
        <AdminDailyReportPanel
          currentAdminUser={currentAdminUser}
          bills={bills}
          customers={customers}
          onStartingBillUpdated={() => refreshLocalData()}
        />
      )}

      {/* TAB 1: Redeemed Bills Manager */}
      {activeTab === 'bills' && (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Customer Name, Phone, Bill #, Prize..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-fuchsia-500 focus:bg-white transition-all"
              />
            </div>

            {/* Filter & Export actions */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Date Filter */}
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as any)}
                className="py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="all">📅 All Dates</option>
                <option value="today">⚡ Today&apos;s Wins</option>
                <option value="yesterday">🗓️ Yesterday</option>
                <option value="week">📆 Last 7 Days</option>
                <option value="month">🗓️ This Month</option>
              </select>

              {/* Date Sort Toggle */}
              <button
                type="button"
                onClick={() => setDateSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
                className="py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer"
                title="Toggle Date Order"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
                <span>{dateSortOrder === 'newest' ? 'Newest' : 'Oldest'}</span>
              </button>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="all">Status: All ({totalBills})</option>
                <option value="claimed">Claimed ({claimedCount})</option>
                <option value="pending">Pending ({pendingCount})</option>
              </select>

              <button
                type="button"
                onClick={() => exportBillsToCSV(bills)}
                disabled={bills.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">CSV</span>
              </button>

              {bills.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="p-2.5 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-bold transition-colors cursor-pointer"
                  title="Clear all records"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Table / List */}
          {filteredBills.length === 0 ? (
            <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <Gift className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-500 font-bold text-sm">No redeemed bills match your filter</p>
              <p className="text-slate-400 text-xs mt-1">
                Customer winnings and bills will automatically appear here date-wise.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold">
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4">Customer Name</th>
                    <th className="py-3 px-4">Phone / WhatsApp</th>
                    <th className="py-3 px-4">Prize Won Details</th>
                    <th className="py-3 px-4">Bill & Amount</th>
                    <th className="py-3 px-4">Counter Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBills.map((bill) => {
                    const voucher = `SS-${bill.billNumber}`;
                    const customerName =
                      bill.customerName ||
                      getCustomerNameForPhone(bill.customerPhone) ||
                      'Customer';

                    return (
                      <tr key={bill.billNumber} className="hover:bg-slate-50/70 transition-colors">
                        {/* 1. Date & Time */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              {new Date(bill.redeemedAt).toLocaleDateString([], {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(bill.redeemedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </td>

                        {/* 2. Customer Name */}
                        <td className="py-3.5 px-4 font-medium text-slate-800">
                          {editingBillNumber === bill.billNumber ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={editingNameValue}
                                onChange={(e) => setEditingNameValue(e.target.value)}
                                className="px-2 py-1 rounded bg-white border border-fuchsia-400 text-xs text-slate-900 w-28"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveCustomerName(bill.billNumber)}
                                className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                                title="Save customer name"
                              >
                                <Check className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 group">
                              <span className="text-slate-900 font-bold">
                                {customerName}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleStartEditCustomerName(bill)}
                                className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-fuchsia-600 rounded transition-opacity cursor-pointer"
                                title="Edit customer name"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </td>

                        {/* 3. Phone & WhatsApp Direct Message */}
                        <td className="py-3.5 px-4 font-mono font-semibold whitespace-nowrap">
                          {bill.customerPhone ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-slate-700 text-xs">+91 {bill.customerPhone}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenWhatsAppModal(
                                    bill.customerPhone!,
                                    customerName,
                                    bill.billNumber,
                                    bill.prize.name
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[10px] transition-colors cursor-pointer"
                                title="Send WhatsApp message directly to customer"
                              >
                                <MessageCircle className="w-3 h-3 text-emerald-600" />
                                <span>WhatsApp</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-400 font-sans text-[11px]">-</span>
                          )}
                        </td>

                        {/* 4. Prize Won Details */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            <Gift className="w-3.5 h-3.5 text-fuchsia-600 shrink-0" />
                            <span>{bill.prize.name}</span>
                          </div>
                          <span className="text-[10px] text-slate-400">{bill.prize.tag}</span>
                        </td>

                        {/* 5. Bill No & Amount */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-900">{bill.billNumber}</div>
                          <span className="text-[11px] font-bold text-fuchsia-700">₹{bill.billAmount.toFixed(2)}</span>
                        </td>

                        {/* 6. Counter Status */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleClaimStatus(bill.billNumber, bill.claimed)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                              bill.claimed
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                            }`}
                            title="Click to toggle status"
                          >
                            {bill.claimed ? (
                              <>
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Handed Over</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3 text-amber-600" />
                                <span>Pending Claim</span>
                              </>
                            )}
                          </button>
                        </td>

                        {/* 7. Actions */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {bill.customerPhone && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenWhatsAppModal(
                                    bill.customerPhone!,
                                    customerName,
                                    bill.billNumber,
                                    bill.prize.name
                                  )
                                }
                                className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                                title="Chat on WhatsApp"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopy(voucher)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-fuchsia-600 hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Copy voucher code"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBill(bill.billNumber)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete/Re-enable this bill"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {copiedCode && (
            <div className="fixed bottom-6 right-6 bg-slate-900 text-white text-xs font-bold py-2 px-4 rounded-xl shadow-xl animate-fadeIn">
              ✓ Copied: {copiedCode}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Counter Bill Lookup / Validator */}
      {activeTab === 'lookup' && (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="max-w-xl mx-auto text-center">
            <div className="w-12 h-12 rounded-2xl bg-fuchsia-100 text-fuchsia-600 flex items-center justify-center mx-auto mb-3">
              <Store className="w-6 h-6" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              Counter Bill & Voucher Verifier
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Verify customer vouchers instantly at the cash counter before handing over the promotional gift.
            </p>

            <div className="relative mt-5">
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="Type or paste customer Bill No (e.g. SS-84920)..."
                className="w-full pl-4 pr-12 py-3.5 text-base font-mono font-bold rounded-2xl bg-slate-50 border-2 border-slate-200 focus:bg-white focus:outline-none focus:border-fuchsia-500 focus:ring-4 focus:ring-fuchsia-500/10 transition-all"
                autoFocus
              />
              {lookupQuery && (
                <button
                  type="button"
                  onClick={() => setLookupQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-600 p-1"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Lookup Result Box */}
          {lookupQuery.trim() && (
            <div className="max-w-xl mx-auto space-y-4">
              {/* Cash Voucher Match */}
              {cashLookupResult && (
                <div className="p-6 rounded-[2rem] bg-amber-50/70 border-2 border-amber-300 text-left space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-900 bg-amber-200 px-3 py-1 rounded-full">
                      <ShieldCheck className="w-4 h-4 text-amber-700" />
                      <span>Cash Discount Voucher</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-600">
                      Code: {cashLookupResult.code}
                    </span>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-amber-200 flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-200">
                      <Coins className="w-7 h-7" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                        1000 Points = ₹100 Cash
                      </span>
                      <h3 className="text-xl font-black text-slate-900 mt-1 font-mono">
                        ₹{cashLookupResult.cashAmount}.00 Cash Discount
                      </h3>
                      <p className="text-xs text-slate-500">
                        Points Deducted from Customer Wallet: {cashLookupResult.pointsRedeemed} Pts
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-amber-100">
                      <span className="text-slate-400 block text-[10px]">Customer WhatsApp</span>
                      <span className="font-mono font-bold text-emerald-700 text-sm">
                        +91 {cashLookupResult.customerPhone}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-amber-100">
                      <span className="text-slate-400 block text-[10px]">Voucher Status</span>
                      <span className={`font-bold text-sm ${cashLookupResult.status === 'used' ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {cashLookupResult.status === 'used'
                          ? `Used on ${new Date(cashLookupResult.usedAt || '').toLocaleDateString()}`
                          : 'Active & Ready for Discount'}
                      </span>
                    </div>
                  </div>

                  {/* Cash Handover / Use at counter button */}
                  <div className="pt-2 flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-amber-900">
                      Rule: Strictly One-Time Use (ஒரு முறை மட்டுமே)
                    </span>

                    {cashLookupResult.status !== 'used' ? (
                      <button
                        type="button"
                        onClick={() => handleMarkCashVoucherUsed(cashLookupResult.code)}
                        className="py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-200 transition-all cursor-pointer"
                      >
                        Deduct ₹{cashLookupResult.cashAmount} & Mark Used ✓
                      </button>
                    ) : (
                      <span className="text-xs font-black text-rose-700 bg-rose-100 px-3 py-1 rounded-lg">
                        Already Used (Expired)
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Scratch Bill Match */}
              {lookupResult && (
                <div className="p-6 rounded-[2rem] bg-fuchsia-50/60 border-2 border-fuchsia-200 text-left space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Valid Winner Voucher</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500">
                      ID: {lookupResult.billNumber}
                    </span>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-fuchsia-100 flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-fuchsia-200">
                      <Gift className="w-7 h-7" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                        {lookupResult.prize.tag}
                      </span>
                      <h3 className="text-lg font-black text-slate-900 mt-1">
                        {lookupResult.prize.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {lookupResult.prize.description}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-fuchsia-100">
                      <span className="text-slate-400 block text-[10px]">Customer WhatsApp</span>
                      <span className="font-mono font-bold text-emerald-700 text-sm">
                        {lookupResult.customerPhone ? `+91 ${lookupResult.customerPhone}` : 'N/A'}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-fuchsia-100">
                      <span className="text-slate-400 block text-[10px]">Purchase Bill Amount</span>
                      <span className="font-bold text-fuchsia-700 text-sm">
                        ₹{lookupResult.billAmount.toFixed(2)}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-fuchsia-100">
                      <span className="text-slate-400 block text-[10px]">Redemption Timestamp</span>
                      <span className="font-medium text-slate-700">
                        {new Date(lookupResult.redeemedAt).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Hand Over Button */}
                  <div className="pt-2 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-slate-700">Gift Handover Status:</p>
                      <p className={`text-xs font-semibold ${lookupResult.claimed ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {lookupResult.claimed ? '✓ Already Handed Over to Customer' : '⚠ Gift Not Handed Over Yet'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleClaimStatus(lookupResult.billNumber, lookupResult.claimed)}
                      className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        lookupResult.claimed
                          ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-200'
                      }`}
                    >
                      {lookupResult.claimed ? 'Mark as Pending' : 'Mark as Handed Over ✓'}
                    </button>
                  </div>
                </div>
              )}

              {/* Earned Bill Match */}
              {earnedBillLookupResult && (
                <div className="p-6 rounded-[2rem] bg-blue-50/70 border-2 border-blue-200 text-left space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-blue-900 bg-blue-100 px-3 py-1 rounded-full">
                      <ShieldCheck className="w-4 h-4 text-blue-600" />
                      <span>Option 1: Bill to Earn Record</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500">
                      Bill No: {earnedBillLookupResult.billNumber}
                    </span>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-blue-100 flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-200 font-black text-sm">
                      +{earnedBillLookupResult.pointsEarned} Pts
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-blue-800 bg-blue-100 px-2 py-0.5 rounded-md">
                        100 Rs = 5 Points (Strictly 1-Time Used)
                      </span>
                      <h3 className="text-lg font-black text-slate-900 mt-1">
                        ₹{earnedBillLookupResult.billAmount.toFixed(2)} ({earnedBillLookupResult.paymentMode} Payment)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Submitted: {new Date(earnedBillLookupResult.submittedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-blue-100">
                      <span className="text-slate-400 block text-[10px]">Customer Account</span>
                      <span className="font-mono font-bold text-blue-700 text-sm">
                        +91 {earnedBillLookupResult.customerPhone}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-blue-100">
                      <span className="text-slate-400 block text-[10px]">Bill Date</span>
                      <span className="font-bold text-slate-800 text-sm">
                        {earnedBillLookupResult.billDate || 'Recorded'}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-blue-100">
                      <span className="text-slate-400 block text-[10px]">Re-use Protection</span>
                      <span className="font-bold text-emerald-700 text-sm">
                        Locked (Cannot be re-used)
                      </span>
                    </div>
                  </div>

                  {earnedBillLookupResult.billImageUrl && (
                    <div className="bg-white p-3.5 rounded-xl border border-blue-100 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={earnedBillLookupResult.billImageUrl}
                          alt="Customer Bill"
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200 shadow-xs shrink-0"
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-800 block">
                            Customer Bill Photo Attached (சரிபார்க்கப்பட்ட ரசீது)
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {earnedBillLookupResult.billImageName || 'Receipt_Image.jpg'}
                          </span>
                        </div>
                      </div>
                      <a
                        href={earnedBillLookupResult.billImageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-xs shrink-0"
                      >
                        View Photo
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Not Found */}
              {!lookupResult && !cashLookupResult && !earnedBillLookupResult && (
                <div className="p-6 rounded-[2rem] bg-rose-50 border border-rose-200 text-center space-y-2">
                  <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
                  <h4 className="font-bold text-rose-900 text-sm">Bill or Cash Voucher Not Found</h4>
                  <p className="text-xs text-rose-700 max-w-sm mx-auto">
                    No scratch gift, cash voucher, or earned bill found for <strong>{lookupQuery}</strong>. Ensure the customer has submitted the bill or generated the voucher on the portal.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Prize Slabs, Quotas & Management */}
      {activeTab === 'prizes' && (
        <ScratchPrizeManager onPrizeUpdated={onRefreshData} />
      )}

      {/* TAB 3: Customer Accounts (Full Admin Access) */}
      {activeTab === 'customers' && (
        <div className="bg-white p-5 sm:p-6 rounded-[2rem] border border-slate-200 shadow-sm space-y-5 animate-fadeIn">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-black text-slate-900">User Accounts (Unique by Phone #)</h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-fuchsia-100 text-fuchsia-800">
                  {uniqueUsers.length} Unique Users
                </span>
                {uniqueUsersResult.duplicatesMerged > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {uniqueUsersResult.duplicatesMerged} duplicate(s) merged
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Every mobile number is shown strictly once across registered accounts, synced wallets, scratch activity, and push notification opt-ins.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-60">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={customerSearchQuery}
                  onChange={(e) => setCustomerSearchQuery(e.target.value)}
                  placeholder="Search phone, name, area..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-fuchsia-600 focus:outline-none rounded-xl text-xs"
                />
              </div>

              <button
                type="button"
                onClick={syncRemoteDirectory}
                disabled={isSyncingDirectory}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                title="Refresh User Accounts"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDirectory ? 'animate-spin' : ''}`} />
                <span>Sync</span>
              </button>

              <button
                type="button"
                onClick={() => exportUniqueUsersToCSV(uniqueUsers)}
                disabled={uniqueUsers.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setUserAccountFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                userAccountFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Unique ({uniqueUsers.length})
            </button>
            <button
              type="button"
              onClick={() => setUserAccountFilter('push_allowed')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                userAccountFilter === 'push_allowed'
                  ? 'bg-amber-600 text-white'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
              }`}
            >
              Push Allowed ({uniqueUsers.filter((u) => u.pushAllowed).length})
            </button>
            <button
              type="button"
              onClick={() => setUserAccountFilter('scratched')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                userAccountFilter === 'scratched'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              Active Scratches ({uniqueUsers.filter((u) => u.billCount > 0).length})
            </button>
          </div>

          {filteredUniqueUsers.length === 0 ? (
            <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <User className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-500 font-bold text-sm">No matching user accounts found</p>
              <p className="text-slate-400 text-xs mt-1">
                Unique phone numbers from accounts, wallets, scratches, and push opt-ins appear here once each.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold text-[10px]">
                    <th className="py-3 px-4">User &amp; Phone (Unique)</th>
                    <th className="py-3 px-4">Push Status</th>
                    <th className="py-3 px-4">SS Coins Wallet</th>
                    <th className="py-3 px-4">Scratch Activity</th>
                    <th className="py-3 px-4">Access / Password</th>
                    <th className="py-3 px-4">Last Active</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUniqueUsers.map((u) => (
                    <tr key={u.phone} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-fuchsia-100 text-fuchsia-700 font-mono font-bold flex items-center justify-center shrink-0">
                            {u.phone.slice(-2)}
                          </div>
                          <div>
                            <p className="font-mono font-bold text-slate-900">
                              +91 {u.phone}
                            </p>
                            <p className="text-[11px] font-semibold text-fuchsia-700">
                              {u.name}
                            </p>
                            <div className="flex flex-wrap gap-1 mt-0.5">
                              {u.sources.map((src) => (
                                <span
                                  key={`${u.phone}-${src}`}
                                  className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-500"
                                >
                                  {src}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {u.pushAllowed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Bell className="w-3 h-3" />
                            <span>{u.pushHasWebPush ? 'Allowed (Web Push)' : 'Allowed'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500">
                            Not Allowed
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div>
                          <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            {u.points.toLocaleString()} SS Coins
                          </span>
                          <span className="block text-[11px] text-emerald-700 font-bold mt-1">
                            ₹{(((u.points || 0) / 1000) * 100).toFixed(2)} value
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-700">
                        {u.billCount > 0 ? (
                          <div>
                            <span className="font-bold text-emerald-700">{u.billCount} bill(s)</span>
                            <span className="text-slate-400 block text-[10px]">
                              ₹{u.totalSpend.toFixed(0)} billed
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">0 scratches</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {u.password ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black px-2 py-0.5 rounded-lg bg-fuchsia-50 text-fuchsia-900 border border-fuchsia-200 text-xs">
                              {u.password}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(u.password!)}
                              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                              title="Copy password"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">
                            Cross-Device Sync
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(u.lastActiveAt).toLocaleDateString('en-IN')}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {u.rawLocalAccount && (
                            <button
                              type="button"
                              onClick={() => handleImpersonateCustomer(u.rawLocalAccount!)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-700 font-bold text-[11px] border border-fuchsia-200 transition-colors cursor-pointer"
                              title="Open Customer Page"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Open</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenWhatsAppModal(u.phone, u.name)}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Send WhatsApp Message"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>

                          {u.rawLocalAccount && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomerAccount(u.phone)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete Local Account"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: WhatsApp Subscribers */}
      {activeTab === 'subscribers' && (

        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">WhatsApp Broadcast Subscribers</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Customer mobile numbers collected for weekly offers, price drops, and sssmart.in coupons
              </p>
            </div>

            <button
              type="button"
              onClick={() => exportSubscribersToCSV(subscribers)}
              disabled={subscribers.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          {subscribers.length === 0 ? (
            <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <Phone className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-500 font-bold text-sm">No WhatsApp subscribers yet</p>
              <p className="text-slate-400 text-xs mt-1">
                Numbers entered in the Member Special or winner screens will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold">
                    <th className="py-3 px-4">Mobile Number</th>
                    <th className="py-3 px-4">Subscribed At</th>
                    <th className="py-3 px-4">Related Bill</th>
                    <th className="py-3 px-4">Prize Won</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subscribers.map((sub, idx) => (
                    <tr key={`${sub.phone}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        +91 {sub.phone}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {new Date(sub.date).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        {sub.billNumber || 'General Join'}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {sub.prize || '-'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <a
                            href={`https://wa.me/91${sub.phone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                            title="Chat on WhatsApp"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteSubscriber(sub.phone)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {/* TAB 6: Free Sanitary Napkin Orders Manager */}
      {activeTab === 'napkins' && (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-slate-900">
                  Free Women Sanitary Napkins Orders
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase">
                  100 Packs / Month SS Care
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify recipient delivery address, dispatch free monthly napkin packs, and view customer reviews
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700">
                Total Claims: {napkinClaims.length}
              </span>
              <button
                type="button"
                onClick={refreshLocalData}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {napkinClaims.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <Heart className="w-12 h-12 mx-auto text-slate-300" />
              <p className="text-sm font-bold text-slate-700">No Sanitary Napkin Claims Yet</p>
              <p className="text-xs text-slate-400">
                When customers claim their free monthly pack from the customer portal, orders will appear here for dispatch.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 uppercase font-black tracking-wider text-[10px]">
                    <th className="py-3 px-4">Tracking #</th>
                    <th className="py-3 px-4">Customer & Phone</th>
                    <th className="py-3 px-4">Delivery Address</th>
                    <th className="py-3 px-4">Pack Spec</th>
                    <th className="py-3 px-4">Claim Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {napkinClaims.map((claim) => (
                    <tr key={claim.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {claim.trackingNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-800">{claim.address.recipientName}</p>
                        <a
                          href={`https://wa.me/91${claim.customerPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-600 hover:underline flex items-center gap-1 font-mono text-[11px]"
                        >
                          <span>{claim.customerPhone}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs text-slate-600">
                        <p className="font-medium text-slate-800">{claim.address.doorAndStreet}</p>
                        <p className="text-[11px]">{claim.address.areaLandmark}, {claim.address.city} - {claim.address.pincode}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-200 text-[10px]">
                          {claim.periodDetails.napkinSize} • {claim.periodDetails.flowPreference}
                        </span>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Next: {claim.periodDetails.nextPeriodDate}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                        {new Date(claim.submittedAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            claim.status === 'delivered'
                              ? 'bg-emerald-100 text-emerald-800'
                              : claim.status === 'dispatched'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {claim.status}
                        </span>
                        {claim.feedbackSubmitted && (
                          <div className="text-[10px] text-emerald-700 font-bold mt-1">
                            Feedback: {claim.feedbackRating}★ ({claim.feedbackComments?.slice(0, 20)}...)
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {claim.status === 'submitted' && (
                            <button
                              type="button"
                              onClick={() => {
                                updateNapkinClaimStatus(claim.id, 'processing');
                                refreshLocalData();
                              }}
                              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-lg text-[10px] font-bold border border-amber-300 transition-colors cursor-pointer"
                            >
                              Process
                            </button>
                          )}
                          {(claim.status === 'submitted' || claim.status === 'processing') && (
                            <button
                              type="button"
                              onClick={() => {
                                updateNapkinClaimStatus(claim.id, 'dispatched', 'SS Super Market Local Rider');
                                refreshLocalData();
                              }}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-900 rounded-lg text-[10px] font-bold border border-blue-300 transition-colors cursor-pointer"
                            >
                              Dispatch
                            </button>
                          )}
                          {claim.status !== 'delivered' && (
                            <button
                              type="button"
                              onClick={() => {
                                updateNapkinClaimStatus(claim.id, 'delivered');
                                refreshLocalData();
                              }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
                            >
                              Mark Delivered
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 7: Custom Domain Link (sssmart.in) */}
      {activeTab === 'domain' && (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-xs">
                <Globe className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <span>Custom Domain Configuration</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                    sssmart.in
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Domain linking settings and DNS records for SS Super Market's official domain
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <a
                href="https://sssmart.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Visit sssmart.in</span>
              </a>
              <a
                href="https://www.whatsmydns.net/#A/sssmart.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Check DNS Status</span>
              </a>
            </div>
          </div>

          {/* Quick Domain Status Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Official Domain Configured in Application</span>
              </p>
              <p className="text-[11px] text-blue-800/80 mt-0.5">
                All customer vouchers, WhatsApp shares, status banners, QR codes, and home delivery links now use <strong>https://sssmart.in</strong>.
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs font-mono font-bold text-blue-900 bg-white/80 px-2.5 py-1 rounded-lg border border-blue-200">
                care: sscare@sssmart.in
              </span>
            </div>
          </div>

          {/* DNS Records Table for Domain Registrar (GoDaddy, Hostinger, Cloudflare, etc.) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                1. DNS Records to Add in Your Domain Registrar (GoDaddy / Hostinger / Cloudflare)
              </h3>
              <span className="text-[11px] text-slate-500">TTL: 3600 or Automatic</span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Record Type</th>
                    <th className="py-3 px-4">Host / Name</th>
                    <th className="py-3 px-4">Points To / Value</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  <tr className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-mono font-bold text-[11px]">
                        CNAME
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">www</td>
                    <td className="py-3 px-4 font-mono text-slate-700">ghs.googlehosted.com.</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText('ghs.googlehosted.com');
                          setCopiedCode('cname');
                          setTimeout(() => setCopiedCode(null), 2000);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] cursor-pointer"
                      >
                        {copiedCode === 'cname' ? 'Copied!' : 'Copy Value'}
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-mono font-bold text-[11px]">
                        A
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">@ (root)</td>
                    <td className="py-3 px-4 font-mono text-slate-700">216.239.32.21</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText('216.239.32.21');
                          setCopiedCode('a1');
                          setTimeout(() => setCopiedCode(null), 2000);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] cursor-pointer"
                      >
                        {copiedCode === 'a1' ? 'Copied!' : 'Copy IP'}
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-mono font-bold text-[11px]">
                        A
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">@ (root)</td>
                    <td className="py-3 px-4 font-mono text-slate-700">216.239.34.21</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText('216.239.34.21');
                          setCopiedCode('a2');
                          setTimeout(() => setCopiedCode(null), 2000);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] cursor-pointer"
                      >
                        {copiedCode === 'a2' ? 'Copied!' : 'Copy IP'}
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-mono font-bold text-[11px]">
                        A
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">@ (root)</td>
                    <td className="py-3 px-4 font-mono text-slate-700">216.239.36.21</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText('216.239.36.21');
                          setCopiedCode('a3');
                          setTimeout(() => setCopiedCode(null), 2000);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] cursor-pointer"
                      >
                        {copiedCode === 'a3' ? 'Copied!' : 'Copy IP'}
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-mono font-bold text-[11px]">
                        A
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">@ (root)</td>
                    <td className="py-3 px-4 font-mono text-slate-700">216.239.38.21</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText('216.239.38.21');
                          setCopiedCode('a4');
                          setTimeout(() => setCopiedCode(null), 2000);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] cursor-pointer"
                      >
                        {copiedCode === 'a4' ? 'Copied!' : 'Copy IP'}
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Step-by-Step Instructions in Tamil & English */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                <span>🇮🇳 தமிழ் வழிமுறைகள் (Tamil Instructions)</span>
              </h4>
              <ol className="text-xs text-slate-700 space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  <strong>Domain Provider லாகின்:</strong> நீங்கள் <code>sssmart.in</code> வாங்கிய GoDaddy, Hostinger அல்லது Cloudflare கணக்கில் உள்நுழையவும்.
                </li>
                <li>
                  <strong>DNS Management திறக்கவும்:</strong> உங்கள் டொமைனில் <em>DNS Records</em> அல்லது <em>Manage DNS</em> பகுதியை தேர்ந்தெடுக்கவும்.
                </li>
                <li>
                  <strong>CNAME மற்றும் A Records சேர்க்கவும்:</strong> மேலே உள்ள அட்டவணையில் உள்ளபடி <code>www</code> CNAME மற்றும் <code>@</code> A Record ஐ பதிவிடவும்.
                </li>
                <li>
                  <strong>Google Cloud Run Mapping:</strong> கூகிள் கிளவுட் கன்சோலில் <em>Cloud Run &gt; Manage Custom Domains</em> சென்று <code>sssmart.in</code> டொமைனை Add Mapping செய்யவும்.
                </li>
                <li>
                  <strong>SSL / HTTPS:</strong> கூகிள் இலவசமாக தானாகவே SSL Certificate வழங்கி 1-2 மணி நேரத்திற்குள் இயங்கத் தொடங்கும்.
                </li>
              </ol>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                <span>🌐 English Step-by-Step Guide</span>
              </h4>
              <ol className="text-xs text-slate-700 space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  <strong>Log in to Registrar:</strong> Go to your domain registrar (GoDaddy, Hostinger, Namecheap, Cloudflare, etc.).
                </li>
                <li>
                  <strong>Open DNS Zone / Records:</strong> Navigate to DNS Management for <code>sssmart.in</code>.
                </li>
                <li>
                  <strong>Add CNAME &amp; A Records:</strong> Point <code>www</code> to <code>ghs.googlehosted.com</code> and add the 4 Google Anycast A Records.
                </li>
                <li>
                  <strong>Add Cloud Run Mapping:</strong> In Google Cloud Console, open Cloud Run &gt; "Manage Custom Domains" &gt; Add Mapping for <code>sssmart.in</code>.
                </li>
                <li>
                  <strong>Free Managed SSL:</strong> Google automatically issues and renews an SSL/TLS certificate for HTTPS protection.
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* TAB: Staff Hub All-in-One 360° Portal */}
      {activeTab === 'staff' && (
        <StaffHubManager currentAdminUser={currentAdminUser} />
      )}

      {/* TAB: Slideshow Manager */}
      {activeTab === 'slideshow' && canAccess('slideshow') && <AdminSlideshowManager />}

      {/* TAB: Push Notifications Manager */}
      {activeTab === 'notifications' && canAccess('notifications') && (
        <AdminNotificationsManager currentAdminUser={currentAdminUser} />
      )}

      {/* TAB: Payment Gateway & UPI Settings */}
      {activeTab === 'payment' && (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6 animate-fadeIn">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base font-black text-slate-900">
                  Payment Gateway &amp; Merchant UPI Settings
                </h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                  Secured NPCI Gateway
                </span>
                {paymentConfig.testMode ? (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                    TEST MODE (சோதனை முறை)
                  </span>
                ) : (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                    LIVE GATEWAY (நேரலை)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Configure primary UPI ID, Google Pay deep-links, QR codes, and receiving bank details. (கட்டண நுழைவாயில் திருத்தம்)
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsPaymentSimOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Simulate Checkout</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPaymentEditorOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Payment Gateway</span>
              </button>
            </div>
          </div>

          {/* Configuration Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200">
              <span className="text-[10px] uppercase font-bold text-blue-700">Primary Merchant UPI VPA</span>
              <p className="text-sm font-mono font-black text-slate-900 truncate mt-1">
                {paymentConfig.upiId}
              </p>
              <span className="text-[11px] text-blue-600 font-medium">Auto-Linked Gateway</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-500">Merchant Business Name</span>
              <p className="text-sm font-black text-slate-900 truncate mt-1">
                {paymentConfig.merchantName}
              </p>
              <span className="text-[11px] text-slate-500 font-medium">Bank Statement Display</span>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">
              <span className="text-[10px] uppercase font-bold text-emerald-700">Enabled Methods</span>
              <p className="text-sm font-black text-emerald-950 mt-1">
                {[
                  paymentConfig.isGpayEnabled && 'Google Pay',
                  paymentConfig.isUpiQrEnabled && 'UPI QR',
                  paymentConfig.isCashEnabled && 'Cash',
                  paymentConfig.isCardEnabled && 'Cards'
                ].filter(Boolean).join(', ')}
              </p>
              <span className="text-[11px] text-emerald-700 font-medium">Active at Checkout</span>
            </div>

            <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200">
              <span className="text-[10px] uppercase font-bold text-purple-700">QR Generation Style</span>
              <p className="text-sm font-black text-purple-950 mt-1 capitalize">
                {paymentConfig.qrCodeStyle === 'custom_image' ? 'Static Standee QR' : 'Dynamic Bill QR'}
              </p>
              <span className="text-[11px] text-purple-600 font-medium">Exact Amount Pre-Encoded</span>
            </div>
          </div>

          {/* Interactive Live QR & Method Toggles */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Store Checkout Payment Options
                </h4>
                <button
                  type="button"
                  onClick={() => setIsPaymentEditorOpen(true)}
                  className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Configure All Credentials</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-xs">
                      G
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Google Pay 1-Tap</span>
                      <span className="text-[10px] text-slate-500">Instant app intent</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={paymentConfig.isGpayEnabled}
                    onChange={(e) => {
                      const updated = savePaymentGatewayConfig({ isGpayEnabled: e.target.checked });
                      setPaymentConfig(updated);
                    }}
                    className="w-4 h-4 text-blue-600 rounded cursor-pointer accent-blue-600"
                  />
                </div>

                <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black text-xs">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">UPI QR Scanner</span>
                      <span className="text-[10px] text-slate-500">PhonePe, Paytm, BHIM</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={paymentConfig.isUpiQrEnabled}
                    onChange={(e) => {
                      const updated = savePaymentGatewayConfig({ isUpiQrEnabled: e.target.checked });
                      setPaymentConfig(updated);
                    }}
                    className="w-4 h-4 text-purple-600 rounded cursor-pointer accent-purple-600"
                  />
                </div>

                <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs">
                      💵
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Cash on Delivery</span>
                      <span className="text-[10px] text-slate-500">POS desk &amp; home delivery</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={paymentConfig.isCashEnabled}
                    onChange={(e) => {
                      const updated = savePaymentGatewayConfig({ isCashEnabled: e.target.checked });
                      setPaymentConfig(updated);
                    }}
                    className="w-4 h-4 text-emerald-600 rounded cursor-pointer accent-emerald-600"
                  />
                </div>

                <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-xs">
                      💳
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Card / POS EDC</span>
                      <span className="text-[10px] text-slate-500">Swipe &amp; Tap machine</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={paymentConfig.isCardEnabled}
                    onChange={(e) => {
                      const updated = savePaymentGatewayConfig({ isCardEnabled: e.target.checked });
                      setPaymentConfig(updated);
                    }}
                    className="w-4 h-4 text-indigo-600 rounded cursor-pointer accent-indigo-600"
                  />
                </div>
              </div>

              {/* Security & Confidentiality Box */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <strong className="text-slate-900 block">Privacy Shield Active</strong>
                  <span className="text-slate-500 text-[11px]">
                    Merchant phone number ({paymentConfig.merchantPhone}) is kept confidential and only verified merchant name is displayed.
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                  Protected
                </span>
              </div>
            </div>

            {/* Right: Live Dynamic QR Box */}
            <div className="lg:col-span-4 bg-slate-900 text-white p-5 rounded-3xl text-center space-y-3 shadow-lg">
              <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider block">
                Official Gateway QR
              </span>

              <div className="inline-block p-3 rounded-2xl bg-white border-2 border-slate-700 shadow-md">
                <img
                  src={getDynamicPaymentQrUrl(250, 'ADM-TEST', 'Admin Verification', paymentConfig)}
                  alt="Payment Gateway QR"
                  className="w-36 h-36 object-contain rounded-lg mx-auto"
                />
                <span className="text-[11px] font-mono font-black text-slate-900 block mt-1">
                  ₹250.00
                </span>
              </div>

              <div className="text-xs text-slate-300">
                <strong>{paymentConfig.merchantName}</strong>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                  {paymentConfig.upiId}
                </p>
              </div>

              <div className="pt-1 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentSimOpen(true)}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors cursor-pointer"
                >
                  Test Pay
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaymentEditorOpen(true)}
                  className="flex-1 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Edit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin WhatsApp Messaging Modal */}
      <AdminWhatsAppModal
        isOpen={whatsAppModal.isOpen}
        onClose={() => setWhatsAppModal((prev) => ({ ...prev, isOpen: false }))}
        customerPhone={whatsAppModal.customerPhone}
        customerName={whatsAppModal.customerName}
        billNumber={whatsAppModal.billNumber}
        prizeName={whatsAppModal.prizeName}
      />

      {/* Admin Weekly 1-Time Excel Report Modal */}
      <AdminWeeklyReportModal
        isOpen={isWeeklyReportModalOpen}
        onClose={() => setIsWeeklyReportModalOpen(false)}
      />

      {/* Payment Gateway Editor Modal */}
      {isPaymentEditorOpen && (
        <PaymentGatewayEditorModal
          isOpen={isPaymentEditorOpen}
          onClose={() => setIsPaymentEditorOpen(false)}
          onSaved={(newCfg) => setPaymentConfig(newCfg)}
        />
      )}

      {/* Payment Gateway Simulator Modal */}
      {isPaymentSimOpen && (
        <PaymentGatewayModal
          isOpen={isPaymentSimOpen}
          onClose={() => setIsPaymentSimOpen(false)}
          orderId={`ADMIN-${Date.now().toString().slice(-4)}`}
          amount={350}
          customerName="Store Admin"
          purposeTitle="Admin Gateway Testing"
          allowCash={true}
          onPaymentSuccess={(res) => {
            alert(`Test payment successful! Txn: ${res.transactionId}, UTR: ${res.utrNumber}`);
            setIsPaymentSimOpen(false);
          }}
        />
      )}
    </div>
  );
};
