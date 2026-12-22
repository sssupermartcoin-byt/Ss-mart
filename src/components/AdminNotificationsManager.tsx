import React, { useState, useEffect, useMemo } from 'react';
import { AdminUser, PushNotification, BannerActionType } from '../types';
import {
  getPushNotifications,
  sendPushNotification,
  deletePushNotification,
  getCustomerAccounts,
  getPushSubscribers,
  deletePushSubscriber,
  exportPushSubscribersToCSV
} from '../utils/prizeEngine';
import {
  EnrichedPushSubscriber,
  PushBroadcastReport,
  deletePushSubscriberFromFirestore,
  exportBroadcastReportToCSV,
  fetchAllPushSubscribersFromFirestore,
  fetchPushBroadcastReportsFromFirestore,
  mergeUniquePushSubscribers,
  normalizePhone10,
  syncPushBroadcastReportToFirestore
} from '../utils/adminDirectoryAndPushSync';
import { soundEffects } from '../utils/audioEffects';
import {
  Bell,
  BellRing,
  Send,
  Trash2,
  Users,
  CheckCircle2,
  Search,
  Download,
  Smartphone,
  Laptop,
  Check,
  Phone,
  Copy,
  ShieldCheck,
  RefreshCw,
  FileBarChart2,
  AlertTriangle,
  Clock,
  ChevronDown,
  ChevronUp,
  Radio,
  Loader2
} from 'lucide-react';

interface AdminNotificationsManagerProps {
  currentAdminUser?: AdminUser | null;
}

export const AdminNotificationsManager: React.FC<AdminNotificationsManagerProps> = ({
  currentAdminUser
}) => {
  const [notifications, setNotifications] = useState<PushNotification[]>(() =>
    getPushNotifications()
  );
  const [customers, setCustomers] = useState(() => getCustomerAccounts());
  const [subscribers, setSubscribers] = useState<EnrichedPushSubscriber[]>(() => {
    const merged = mergeUniquePushSubscribers([getPushSubscribers()], getCustomerAccounts());
    return merged.subscribers;
  });
  const [duplicatesMerged, setDuplicatesMerged] = useState<number>(0);
  const [reports, setReports] = useState<PushBroadcastReport[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [lastSendReport, setLastSendReport] = useState<PushBroadcastReport | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<PushNotification['type']>('festival');
  const [actionType, setActionType] = useState<BannerActionType>('scratch_and_win');
  const [actionUrl, setActionUrl] = useState('');
  const [targetPhone, setTargetPhone] = useState('all');
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Subscriber filters & search
  const [subscriberSearch, setSubscriberSearch] = useState('');
  const [subscriberFilter, setSubscriberFilter] = useState<'all' | 'phone' | 'webpush' | 'web'>('all');
  const [reportSearch, setReportSearch] = useState('');
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'compose' | 'subscribers' | 'reports' | 'history'>('compose');
  const [isLiveSseConnected, setIsLiveSseConnected] = useState(false);

  const fetchAllData = async () => {
    setIsSyncing(true);
    try {
      const freshCustomers = getCustomerAccounts();
      setCustomers(freshCustomers);
      setNotifications(getPushNotifications());

      const localSubs = getPushSubscribers() as EnrichedPushSubscriber[];

      const [serverSubsRes, firestoreSubs, serverReportsRes, firestoreReports] =
        await Promise.all([
          fetch('/api/push-subscribers').then((r) => (r.ok ? r.json() : [])).catch(() => []),
          fetchAllPushSubscribersFromFirestore().catch(() => []),
          fetch('/api/notifications/reports').then((r) => (r.ok ? r.json() : [])).catch(() => []),
          fetchPushBroadcastReportsFromFirestore().catch(() => [])
        ]);

      const serverSubs: EnrichedPushSubscriber[] = Array.isArray(serverSubsRes)
        ? serverSubsRes.map((s: any) => ({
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

      const { subscribers: mergedSubs, duplicatesMerged: mergedCount } =
        mergeUniquePushSubscribers([serverSubs, firestoreSubs, localSubs], freshCustomers);

      setSubscribers(mergedSubs);
      setDuplicatesMerged(mergedCount);

      // Merge reports from server & Firestore deduplicated by id
      const repMap = new Map<string, PushBroadcastReport>();
      (Array.isArray(serverReportsRes) ? serverReportsRes : []).forEach((r: PushBroadcastReport) => {
        if (r && r.id) repMap.set(r.id, r);
      });
      firestoreReports.forEach((r) => {
        if (r && r.id && !repMap.has(r.id)) {
          repMap.set(r.id, r);
        }
      });
      const sortedReports = Array.from(repMap.values()).sort(
        (a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()
      );
      setReports(sortedReports);
      if (!selectedReportId && sortedReports.length > 0) {
        setSelectedReportId(sortedReports[0].id);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    fetchAllData();

    const handleSubChanged = () => {
      fetchAllData();
    };
    window.addEventListener('ss_push_subscribers_changed', handleSubChanged);

    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/notifications/stream');
      eventSource.onopen = () => setIsLiveSseConnected(true);
      eventSource.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (
            data.type === 'push_subscriber_new' ||
            data.type === 'push_subscriber_approved' ||
            data.type === 'test_notification'
          ) {
            soundEffects.playNotificationChime();
            fetchAllData();
            setSuccessBanner(`Live push update: ${data.message || data.title}`);
            setTimeout(() => setSuccessBanner(null), 5000);
          }
        } catch {
          // ignore
        }
      };
      eventSource.onerror = () => setIsLiveSseConnected(false);
    } catch {
      // ignore
    }

    return () => {
      window.removeEventListener('ss_push_subscribers_changed', handleSubChanged);
      if (eventSource) eventSource.close();
    };
  }, []);

  const phoneCount = useMemo(
    () => subscribers.filter((s) => Boolean(s.phone)).length,
    [subscribers]
  );
  const webPushCount = useMemo(
    () => subscribers.filter((s) => Boolean(s.hasWebPush)).length,
    [subscribers]
  );
  const webDeviceCount = useMemo(
    () => subscribers.filter((s) => !s.phone).length,
    [subscribers]
  );

  const reportStats = useMemo(() => {
    return reports.reduce(
      (acc, r) => {
        acc.targeted += Number(r.targetedCount || 0);
        acc.delivered += Number(r.deliveredCount || 0);
        acc.queued += Number(r.inAppQueuedCount || 0);
        acc.failed += Number(r.failedCount || 0);
        return acc;
      },
      { targeted: 0, delivered: 0, queued: 0, failed: 0 }
    );
  }, [reports]);

  const filteredSubscribers = useMemo(() => {
    const q = subscriberSearch.trim().toLowerCase();
    return subscribers.filter((s) => {
      if (subscriberFilter === 'phone' && !s.phone) return false;
      if (subscriberFilter === 'webpush' && !s.hasWebPush) return false;
      if (subscriberFilter === 'web' && s.phone) return false;

      if (!q) return true;
      const matchName = s.customerName?.toLowerCase().includes(q);
      const matchPhone = s.phone?.includes(q);
      const matchId = s.id.toLowerCase().includes(q);
      const matchSource = s.source?.toLowerCase().includes(q);
      return matchName || matchPhone || matchId || matchSource;
    });
  }, [subscribers, subscriberSearch, subscriberFilter]);

  const filteredReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter((r) => {
      if (r.title.toLowerCase().includes(q) || r.message.toLowerCase().includes(q)) return true;
      if (r.targetPhone && r.targetPhone.includes(q)) return true;
      return (r.recipients || []).some(
        (rec) =>
          (rec.phone && rec.phone.includes(q)) ||
          rec.customerName.toLowerCase().includes(q)
      );
    });
  }, [reports, reportSearch]);

  const uniqueCustomerPhonesForDropdown = useMemo(() => {
    const subPhoneSet = new Set(subscribers.map((s) => s.phone).filter(Boolean));
    return customers.filter((c) => {
      const p = normalizePhone10(c.whatsappNumber);
      return p && !subPhoneSet.has(p);
    });
  }, [customers, subscribers]);

  const presets = [
    {
      label: 'Mega Special Offer',
      title: 'SS Super Market Mega Offer & Assured Gifts!',
      message:
        'Shop Rs.99+ today at SS Super Market and unlock guaranteed prizes with Scratch & Win cards!',
      type: 'offer' as const,
      actionType: 'scratch_and_win' as const
    },
    {
      label: 'Bill to SS Coins Cashback',
      title: 'Convert Your Bill to SS Coins Today!',
      message:
        'Upload your SS Super Market bill inside Wallet to claim SS Coins. 1,000 SS Coins = Rs.100 value!',
      type: 'offer' as const,
      actionType: 'bill_to_points' as const
    },
    {
      label: 'Online Order (sssmart.in)',
      title: 'Order Groceries Online at sssmart.in',
      message:
        'Order fresh groceries from home at sssmart.in with fast doorstep delivery!',
      type: 'announcement' as const,
      actionType: 'external_url' as const,
      actionUrl: 'https://sssmart.in'
    }
  ];

  const handleApplyPreset = (p: (typeof presets)[0]) => {
    setTitle(p.title);
    setMessage(p.message);
    setType(p.type);
    setActionType(p.actionType);
    if (p.actionUrl) setActionUrl(p.actionUrl);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      setErrorBanner('Please enter both Title and Message.');
      return;
    }

    setIsSending(true);
    setErrorBanner(null);
    setSuccessBanner(null);

    const cleanTargetPhone =
      targetPhone === 'all' ? undefined : normalizePhone10(targetPhone) || targetPhone;

    try {
      sendPushNotification({
        title: title.trim(),
        message: message.trim(),
        type,
        actionType,
        actionUrl: actionUrl.trim() || undefined,
        targetPhone: cleanTargetPhone
      });

      const knownSubscribers = subscribers.map((s) => ({
        id: s.id,
        phone: s.phone,
        customerName: s.customerName,
        source: s.source,
        permission: s.permission || 'granted',
        deviceInfo: s.deviceInfo,
        optedInAt: s.optedInAt,
        lastActiveAt: s.lastActiveAt
      }));

      const res = await fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          type,
          actionUrl: actionUrl.trim() || '/',
          target: cleanTargetPhone ? 'customer' : 'all',
          targetPhone: cleanTargetPhone,
          sentBy: currentAdminUser?.fullName || currentAdminUser?.username || 'Admin',
          knownSubscribers
        })
      });

      if (res.ok) {
        const data = await res.json();
        const serverReport: PushBroadcastReport | undefined = data.report;
        if (serverReport) {
          setLastSendReport(serverReport);
          setSelectedReportId(serverReport.id);
          setReports((prev) => [
            serverReport,
            ...prev.filter((item) => item.id !== serverReport.id)
          ]);
          await syncPushBroadcastReportToFirestore(serverReport);
          setSuccessBanner(
            `Sent to ${serverReport.targetedCount} allowed recipient(s): ${serverReport.deliveredCount} Web Push delivered, ${serverReport.inAppQueuedCount} In-App queued, ${serverReport.failedCount} failed.`
          );
        } else {
          setSuccessBanner('Notification sent to all allowed subscribers.');
        }
      } else {
        // Offline / server fallback report so admin always gets a report record
        const targetList = cleanTargetPhone
          ? subscribers.filter((s) => s.phone === cleanTargetPhone)
          : subscribers;
        const nowIso = new Date().toISOString();
        const fallbackReport: PushBroadcastReport = {
          id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: title.trim(),
          message: message.trim(),
          type,
          actionUrl: actionUrl.trim() || '/',
          targetType: cleanTargetPhone ? 'phone' : 'all',
          targetPhone: cleanTargetPhone,
          sentAt: nowIso,
          sentBy: currentAdminUser?.fullName || currentAdminUser?.username || 'Admin',
          totalAllowed: subscribers.length,
          targetedCount: targetList.length,
          deliveredCount: 0,
          inAppQueuedCount: targetList.length,
          failedCount: 0,
          recipients: targetList.map((s) => ({
            id: s.id,
            phone: s.phone,
            customerName: s.customerName || 'SS Member',
            deviceInfo: s.deviceInfo,
            channel: 'in_app_queue',
            status: 'queued_in_app',
            deliveredAt: nowIso
          }))
        };
        setLastSendReport(fallbackReport);
        setSelectedReportId(fallbackReport.id);
        setReports((prev) => [fallbackReport, ...prev]);
        await syncPushBroadcastReportToFirestore(fallbackReport);
        setSuccessBanner(
          `Saved & queued in-app for ${fallbackReport.targetedCount} allowed recipient(s).`
        );
      }

      soundEffects.playNotificationChime();
      setNotifications(getPushNotifications());
      setTitle('');
      setMessage('');
    } catch {
      setErrorBanner('Could not complete broadcast send. Please retry.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSendTestPush = async (subscriberId?: string, phone?: string) => {
    try {
      const res = await fetch('/api/push-subscribers/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscriberId, phone, force: true })
      });
      if (res.ok) {
        const result = await res.json();
        soundEffects.playNotificationChime();
        setSuccessBanner(
          `Test push dispatched: ${result.sentCount || 0} Web Push delivered out of ${result.totalTargets || 0} target(s).`
        );
        setTimeout(() => setSuccessBanner(null), 5000);
        fetchAllData();
      }
    } catch {
      setErrorBanner('Failed to send test push notification.');
    }
  };

  const handleApproveSubscriber = async (subscriberId: string) => {
    try {
      const res = await fetch(`/api/push-subscribers/${subscriberId}/approve`, {
        method: 'POST'
      });
      if (res.ok) {
        soundEffects.playNotificationChime();
        setSuccessBanner('Push subscriber approved and notified.');
        setTimeout(() => setSuccessBanner(null), 4000);
        fetchAllData();
      }
    } catch {
      setErrorBanner('Failed to approve subscriber.');
    }
  };

  const handleDeleteNotification = (id: string) => {
    deletePushNotification(id);
    setNotifications(getPushNotifications());
  };

  const handleDeleteSubscriber = async (sub: EnrichedPushSubscriber) => {
    deletePushSubscriber(sub.phone || sub.id);
    await deletePushSubscriberFromFirestore(sub.phone || sub.id);
    setSubscribers((prev) => prev.filter((item) => item.id !== sub.id));
  };

  const handleCopyPhone = (phone: string) => {
    navigator.clipboard.writeText(phone);
    setCopiedPhone(phone);
    setTimeout(() => setCopiedPhone(null), 2000);
  };

  const handleSelectSubscriberForPush = (phone?: string) => {
    if (phone) {
      setTargetPhone(phone);
      setActiveTab('compose');
    }
  };

  const handleSendDirectWhatsApp = (sub: EnrichedPushSubscriber) => {
    if (!sub.phone) return;
    const greeting = encodeURIComponent(
      `Vanakkam ${sub.customerName || 'Customer'}, SS Super Market special offers are live! Visit: sssmart.in`
    );
    window.open(`https://wa.me/91${sub.phone}?text=${greeting}`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Top Hero Summary */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-fuchsia-700 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-amber-100 text-xs font-bold uppercase tracking-wider">
              <BellRing className="w-3.5 h-3.5 text-amber-200 animate-pulse" />
              <span>Push Notifications &amp; Delivery Reports</span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-black text-white flex flex-wrap items-center gap-3">
              <span>{subscribers.length} Allowed Users</span>
              <span className="text-xs font-bold bg-emerald-500/90 text-white px-3 py-1 rounded-full shadow-sm">
                {phoneCount} with Phone #
              </span>
              {duplicatesMerged > 0 && (
                <span className="text-[11px] font-bold bg-white/20 text-white px-2.5 py-0.5 rounded-full">
                  {duplicatesMerged} duplicate(s) merged
                </span>
              )}
            </h3>

            <p className="text-xs sm:text-sm text-amber-100/90 max-w-2xl leading-relaxed">
              Every customer who allowed push notifications appears once per mobile number. Send broadcasts to all allowed users and track full delivery reports below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => exportPushSubscribersToCSV(subscribers)}
              className="px-4 py-2.5 rounded-2xl bg-white text-slate-900 hover:bg-amber-50 font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Download className="w-4 h-4 text-amber-600" />
              <span>Export Allowed ({subscribers.length})</span>
            </button>

            <button
              type="button"
              onClick={fetchAllData}
              disabled={isSyncing}
              className="p-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white transition-all cursor-pointer disabled:opacity-60"
              title="Refresh Subscribers & Reports"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* 4 Metric Mini-Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/20">
          <div className="bg-black/20 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10">
            <div className="flex items-center justify-between text-amber-200 text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" />
                With Phone #
              </span>
            </div>
            <p className="text-2xl font-black text-white mt-1">{phoneCount}</p>
            <p className="text-[11px] text-amber-200/80">Unique 10-digit numbers</p>
          </div>

          <div className="bg-black/20 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10">
            <div className="flex items-center justify-between text-amber-200 text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5" />
                Web Push Ready
              </span>
            </div>
            <p className="text-2xl font-black text-emerald-300 mt-1">{webPushCount}</p>
            <p className="text-[11px] text-amber-200/80">Background push enabled</p>
          </div>

          <div className="bg-black/20 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10">
            <div className="flex items-center justify-between text-amber-200 text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <Laptop className="w-3.5 h-3.5" />
                Browser Only
              </span>
            </div>
            <p className="text-2xl font-black text-white mt-1">{webDeviceCount}</p>
            <p className="text-[11px] text-amber-200/80">No phone linked yet</p>
          </div>

          <div className="bg-black/20 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10">
            <div className="flex items-center justify-between text-amber-200 text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <FileBarChart2 className="w-3.5 h-3.5" />
                Broadcast Reports
              </span>
              <span className={`text-[10px] font-bold ${isLiveSseConnected ? 'text-emerald-300' : 'text-amber-200'}`}>
                {isLiveSseConnected ? 'Live' : 'Sync'}
              </span>
            </div>
            <p className="text-2xl font-black text-white mt-1">{reports.length}</p>
            <p className="text-[11px] text-amber-200/80">{reportStats.targeted} total targeted</p>
          </div>
        </div>
      </div>

      {/* Banners */}
      {successBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs font-bold text-emerald-900">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successBanner}</span>
          </div>
          {lastSendReport && (
            <button
              type="button"
              onClick={() => {
                setSelectedReportId(lastSendReport.id);
                setActiveTab('reports');
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0 cursor-pointer"
            >
              View Full Report
            </button>
          )}
        </div>
      )}

      {errorBanner && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-xs font-bold text-rose-900">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Navigation Subtabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('compose')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'compose'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>Compose &amp; Send</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('subscribers')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'subscribers'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Allowed Users ({subscribers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'reports'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileBarChart2 className="w-3.5 h-3.5" />
          <span>Delivery Reports ({reports.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'history'
              ? 'bg-fuchsia-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Sent History ({notifications.length})</span>
        </button>
      </div>

      {/* TAB 1: COMPOSE & SEND */}
      {activeTab === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Send Push Notification</h4>
                <p className="text-xs text-slate-500">
                  Sends to all {subscribers.length} allowed user(s) ({phoneCount} with phone #) and generates a full delivery report.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 text-[11px] font-bold border border-amber-200">
                {targetPhone === 'all' ? `All ${subscribers.length} Allowed` : `+91 ${targetPhone}`}
              </span>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                Quick Offer Presets
              </label>
              <div className="flex flex-wrap gap-2">
                {presets.map((p, idx) => (
                  <button
                    key={`preset-${idx}`}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-fuchsia-400 bg-slate-50 hover:bg-fuchsia-50/50 text-[11px] font-semibold text-slate-700 hover:text-fuchsia-900 transition-colors cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSend} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Target Audience
                </label>
                <select
                  value={targetPhone}
                  onChange={(e) => setTargetPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white"
                >
                  <option value="all">
                    Send to All Allowed Subscribers ({subscribers.length} unique)
                  </option>
                  {subscribers.some((s) => Boolean(s.phone)) && (
                    <optgroup label="Allowed Users with Phone Number">
                      {subscribers
                        .filter((s) => Boolean(s.phone))
                        .map((s) => (
                          <option key={`sub-opt-${s.id}`} value={s.phone}>
                            {s.customerName || 'SS Member'} (+91 {s.phone})
                            {s.hasWebPush ? ' — Web Push' : ' — In-App'}
                          </option>
                        ))}
                    </optgroup>
                  )}
                  {uniqueCustomerPhonesForDropdown.length > 0 && (
                    <optgroup label="Other Registered Accounts">
                      {uniqueCustomerPhonesForDropdown.map((c) => (
                        <option key={`cust-opt-${c.whatsappNumber}`} value={c.whatsappNumber}>
                          {c.name || 'Member'} (+91 {c.whatsappNumber})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Notification Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. SS Super Market Mega Weekend Offer!"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-fuchsia-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Message Body
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Enter message customers will receive..."
                  rows={3}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-fuchsia-500 focus:outline-none resize-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">Category</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as PushNotification['type'])}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-fuchsia-500 focus:outline-none bg-white"
                  >
                    <option value="festival">Festival Celebration</option>
                    <option value="offer">Special Offer / Discount</option>
                    <option value="announcement">Store Announcement</option>
                    <option value="reward">Prize &amp; Reward Alert</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    Click Action
                  </label>
                  <select
                    value={actionType}
                    onChange={(e) => setActionType(e.target.value as BannerActionType)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-fuchsia-500 focus:outline-none bg-white"
                  >
                    <option value="scratch_and_win">Open Scratch &amp; Win Card</option>
                    <option value="bill_to_points">Open Bill Points Upload</option>
                    <option value="free_napkins">Open Free Napkin Welfare</option>
                    <option value="external_url">Open Website Link (sssmart.in)</option>
                  </select>
                </div>
              </div>

              {actionType === 'external_url' && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">Website URL</label>
                  <input
                    type="url"
                    value={actionUrl}
                    onChange={(e) => setActionUrl(e.target.value)}
                    placeholder="https://sssmart.in"
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-fuchsia-500 focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isSending}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-600 to-fuchsia-600 hover:from-amber-700 hover:to-fuchsia-700 disabled:opacity-60 text-white font-bold text-xs shadow-md shadow-fuchsia-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                {isSending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending &amp; Building Delivery Report...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>
                      Send Push to{' '}
                      {targetPhone === 'all'
                        ? `All ${subscribers.length} Allowed Users`
                        : `+91 ${targetPhone}`}
                    </span>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 space-y-4">
            {/* Live Preview */}
            <div className="bg-slate-900 rounded-3xl p-5 text-white shadow-sm space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-amber-400" />
                  Live Phone Preview
                </span>
                <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-300">
                  Push Alert
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-amber-500 text-slate-900 font-black text-[10px] flex items-center justify-center">
                    SS
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">SS Super Market</h5>
                    <p className="text-[9px] text-slate-400">now</p>
                  </div>
                </div>
                <h6 className="text-xs font-black text-amber-300">
                  {title || 'SS Super Market Special Offer!'}
                </h6>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {message || 'Exclusive discounts and scratch cards await you at SS Super Market!'}
                </p>
              </div>
            </div>

            {/* Latest Send Report Snapshot */}
            {lastSendReport && (
              <div className="bg-emerald-50 rounded-3xl border border-emerald-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-emerald-900 uppercase tracking-wider">
                    Latest Send Report
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedReportId(lastSendReport.id);
                      setActiveTab('reports');
                    }}
                    className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    Details &rarr;
                  </button>
                </div>
                <p className="text-xs font-bold text-slate-900 truncate">{lastSendReport.title}</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white rounded-xl p-2 border border-emerald-100">
                    <p className="text-sm font-black text-emerald-700">
                      {lastSendReport.deliveredCount}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500">Web Push</p>
                  </div>
                  <div className="bg-white rounded-xl p-2 border border-emerald-100">
                    <p className="text-sm font-black text-amber-600">
                      {lastSendReport.inAppQueuedCount}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500">In-App</p>
                  </div>
                  <div className="bg-white rounded-xl p-2 border border-emerald-100">
                    <p className="text-sm font-black text-rose-600">
                      {lastSendReport.failedCount}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500">Failed</p>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Allowed Users List */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Allowed Users ({subscribers.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setActiveTab('subscribers')}
                  className="text-xs text-amber-600 hover:text-amber-700 font-bold cursor-pointer"
                >
                  View All &rarr;
                </button>
              </div>

              <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                {subscribers.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">No allowed users yet.</p>
                ) : (
                  subscribers.slice(0, 6).map((sub) => (
                    <div
                      key={`sub-prev-${sub.id}`}
                      className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 font-bold flex items-center justify-center text-xs shrink-0">
                          {sub.customerName?.charAt(0) || 'C'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{sub.customerName}</p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {sub.phone ? `+91 ${sub.phone}` : 'Browser Device'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          sub.hasWebPush
                            ? 'text-emerald-700 bg-emerald-50 border border-emerald-200'
                            : 'text-amber-700 bg-amber-50 border border-amber-200'
                        }`}
                      >
                        {sub.hasWebPush ? 'Web Push' : 'In-App'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ALLOWED SUBSCRIBERS LIST (WITH PHONE NUMBERS, DEDUPLICATED) */}
      {activeTab === 'subscribers' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                <span>Push Allowed Users (Unique by Phone #)</span>
                <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                  {subscribers.length} Unique
                </span>
              </h4>
              <p className="text-xs text-slate-500">
                Shows every user who allowed push notifications with their mobile number. Duplicate entries for the same phone are automatically merged.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSendTestPush()}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm cursor-pointer active:scale-95"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Send Test Push to All</span>
              </button>

              <button
                type="button"
                onClick={() => exportPushSubscribersToCSV(subscribers)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={subscriberSearch}
                onChange={(e) => setSubscriberSearch(e.target.value)}
                placeholder="Search by customer name or phone number..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setSubscriberFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  subscriberFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                All ({subscribers.length})
              </button>
              <button
                type="button"
                onClick={() => setSubscriberFilter('phone')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  subscriberFilter === 'phone' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                With Phone ({phoneCount})
              </button>
              <button
                type="button"
                onClick={() => setSubscriberFilter('webpush')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  subscriberFilter === 'webpush' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Web Push ({webPushCount})
              </button>
              <button
                type="button"
                onClick={() => setSubscriberFilter('web')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  subscriberFilter === 'web' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Browser ({webDeviceCount})
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">User Name</th>
                  <th className="px-4 py-3">Mobile Number</th>
                  <th className="px-4 py-3">Push Channel</th>
                  <th className="px-4 py-3">Allowed At</th>
                  <th className="px-4 py-3">Device / Source</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubscribers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <Bell className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                      <p className="text-xs font-semibold">No allowed users found matching filter</p>
                    </td>
                  </tr>
                ) : (
                  filteredSubscribers.map((sub) => (
                    <tr key={`sub-row-${sub.id}`} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-fuchsia-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                            {sub.customerName?.charAt(0) || 'C'}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{sub.customerName}</p>
                            {sub.deviceCount && sub.deviceCount > 1 && (
                              <p className="text-[10px] text-slate-500">{sub.deviceCount} devices</p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-mono">
                        {sub.phone ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900">+91 {sub.phone}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyPhone(sub.phone!)}
                              className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
                              title="Copy Phone"
                            >
                              {copiedPhone === sub.phone ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No phone linked</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        {sub.hasWebPush ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Web Push Ready</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Allowed (In-App)</span>
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                        {new Date(sub.optedInAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="capitalize font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                          {sub.source ? sub.source.replace(/_/g, ' ') : 'Opt-in'}
                        </span>
                        <p className="text-[10px] text-slate-400 mt-0.5">{sub.deviceInfo}</p>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSendTestPush(sub.id, sub.phone)}
                            className="px-2 py-1 rounded-lg bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-700 text-[11px] font-bold border border-fuchsia-200 cursor-pointer"
                            title="Send test push"
                          >
                            Test
                          </button>

                          <button
                            type="button"
                            onClick={() => handleApproveSubscriber(sub.id)}
                            className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-200 cursor-pointer"
                            title="Re-verify & approve"
                          >
                            Approve
                          </button>

                          {sub.phone && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSelectSubscriberForPush(sub.phone)}
                                className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold border border-amber-200 cursor-pointer"
                              >
                                Send
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSendDirectWhatsApp(sub)}
                                className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer"
                                title="Chat on WhatsApp"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteSubscriber(sub)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DETAILED DELIVERY REPORTS */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-slate-900">
                Push Notification Delivery Reports ({reports.length})
              </h4>
              <p className="text-xs text-slate-500">
                Click any broadcast to view the exact per-user delivery report with phone numbers and statuses.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
                placeholder="Search title, phone, name..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Aggregate KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-[10px] font-bold uppercase text-slate-500">Total Targeted</p>
              <p className="text-xl font-black text-slate-900 mt-0.5">{reportStats.targeted}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
              <p className="text-[10px] font-bold uppercase text-emerald-700">Web Push Delivered</p>
              <p className="text-xl font-black text-emerald-800 mt-0.5">{reportStats.delivered}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
              <p className="text-[10px] font-bold uppercase text-amber-700">In-App Queued</p>
              <p className="text-xl font-black text-amber-800 mt-0.5">{reportStats.queued}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200">
              <p className="text-[10px] font-bold uppercase text-rose-700">Failed / Expired</p>
              <p className="text-xl font-black text-rose-800 mt-0.5">{reportStats.failed}</p>
            </div>
          </div>

          {filteredReports.length === 0 ? (
            <div className="py-12 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <FileBarChart2 className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="text-xs font-semibold">No broadcast delivery reports yet</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Send a push notification from Compose &amp; Send to see its detailed recipient report here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((rep) => {
                const isExpanded = selectedReportId === rep.id;
                return (
                  <div
                    key={rep.id}
                    className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/50"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedReportId(isExpanded ? null : rep.id)}
                      className="w-full p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-slate-100/70 transition-colors cursor-pointer"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h5 className="text-xs font-black text-slate-900">{rep.title}</h5>
                          <span className="capitalize text-[10px] font-bold px-2 py-0.5 rounded bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200">
                            {rep.type}
                          </span>
                          <span className="text-[10px] font-mono bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                            {rep.targetType === 'phone' && rep.targetPhone
                              ? `Direct: +91 ${rep.targetPhone}`
                              : `All Allowed (${rep.targetedCount})`}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-1">{rep.message}</p>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          <span>
                            {new Date(rep.sentAt).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                          {rep.sentBy && <span>· by {rep.sentBy}</span>}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          {rep.deliveredCount} Delivered
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-amber-100 text-amber-800 text-[10px] font-bold">
                          {rep.inAppQueuedCount} In-App
                        </span>
                        {rep.failedCount > 0 && (
                          <span className="px-2 py-1 rounded-lg bg-rose-100 text-rose-800 text-[10px] font-bold">
                            {rep.failedCount} Failed
                          </span>
                        )}
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-500" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-500" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-slate-200 bg-white p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <p className="text-xs font-bold text-slate-800">
                            Recipient Delivery Details ({(rep.recipients || []).length})
                          </p>
                          <button
                            type="button"
                            onClick={() => exportBroadcastReportToCSV(rep)}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Export Report CSV</span>
                          </button>
                        </div>

                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                              <tr>
                                <th className="px-3 py-2.5">Recipient Name</th>
                                <th className="px-3 py-2.5">Phone Number</th>
                                <th className="px-3 py-2.5">Channel</th>
                                <th className="px-3 py-2.5">Status</th>
                                <th className="px-3 py-2.5">Details</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {(rep.recipients || []).length === 0 ? (
                                <tr>
                                  <td colSpan={5} className="py-6 text-center text-slate-400">
                                    No recipient rows recorded.
                                  </td>
                                </tr>
                              ) : (
                                rep.recipients.map((rec, idx) => (
                                  <tr key={`${rep.id}-rec-${idx}`} className="hover:bg-slate-50/70">
                                    <td className="px-3 py-2.5 font-bold text-slate-900">
                                      {rec.customerName}
                                    </td>
                                    <td className="px-3 py-2.5 font-mono text-slate-800">
                                      {rec.phone ? `+91 ${rec.phone}` : 'Web Device'}
                                    </td>
                                    <td className="px-3 py-2.5 text-[11px] text-slate-600">
                                      {rec.channel === 'web_push' ? 'Web Push' : 'In-App Queue'}
                                    </td>
                                    <td className="px-3 py-2.5">
                                      {rec.status === 'delivered' ? (
                                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                          Delivered
                                        </span>
                                      ) : rec.status === 'failed' ? (
                                        <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                                          Failed
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                          In-App Sent
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-3 py-2.5 text-[11px] text-slate-500">
                                      {rec.error || rec.deviceInfo || 'Sent successfully'}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SENT NOTIFICATION HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-base font-bold text-slate-900">
                Sent History ({notifications.length})
              </h4>
              <p className="text-xs text-slate-500">
                Local broadcast log saved in this browser.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {notifications.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <Bell className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                <p className="text-xs font-semibold">No notifications sent yet</p>
              </div>
            ) : (
              notifications.map((n, idx) => (
                <div
                  key={`notif-card-${n.id || idx}`}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h5 className="text-xs font-bold text-slate-900">{n.title}</h5>
                      <span className="capitalize font-semibold text-fuchsia-700 bg-fuchsia-50 px-2 py-0.5 rounded text-[10px] border border-fuchsia-200">
                        {n.type}
                      </span>
                      {n.targetPhone && (
                        <span className="font-mono text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                          +91 {n.targetPhone}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">{n.message}</p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(n.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteNotification(n.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
