import React, { useState, useEffect, useMemo } from 'react';
import { AdminUser, CustomerAccount, RedeemedBill } from '../../types';
import {
  DailyBillConfig,
  DAILY_BILL_CONFIG_EVENT,
  DEFAULT_STARTING_BILL_NUMBER,
  fetchCrossDeviceDailyActivity,
  fetchDailyBillLogs,
  fetchRemoteDailyBillConfig,
  getActiveStartingBillNumber,
  getStoredDailyBillConfig,
  getStoredDailyBillLogs,
  getTodayISTDateKey,
  saveDailyStartingBillNumber,
  toISTDateKey
} from '../../utils/dailyBillConfig';
import {
  BuildToWinEntry,
  getBuildToWinEntries,
  getCustomerNameForPhone,
  getRedeemedBills
} from '../../utils/prizeEngine';
import {
  Calendar,
  CheckCircle2,
  AlertCircle,
  Download,
  Gift,
  Hash,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trophy,
  Users,
  IndianRupee,
  Clock,
  Coins,
  Receipt
} from 'lucide-react';

interface AdminDailyReportPanelProps {
  currentAdminUser?: AdminUser | null;
  bills: RedeemedBill[];
  customers: CustomerAccount[];
  onStartingBillUpdated?: (newMinBill: number) => void;
}

type DailySubTab = 'scratches' | 'bill_to_win' | 'bill_history';

function formatISTDateLabel(dateKey: string): string {
  if (!dateKey) return '-';
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function formatISTTime(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function getYesterdayISTDateKey(): string {
  const now = new Date();
  const y = new Date(now.getTime() - 86400000);
  return getTodayISTDateKey(y);
}

function isGiftWon(bill: RedeemedBill): boolean {
  const cat = (bill.prize?.category || '').toLowerCase();
  const type = (bill.prize?.prizeType || '').toLowerCase();
  if (type === 'notice') return false;
  if (cat.includes('notice') || cat.includes('better luck')) return false;
  return true;
}

function isBillToWinCoinTransfer(entry: BuildToWinEntry): boolean {
  const num = (entry.billNumber || '').toUpperCase();
  return num.startsWith('QR-BTW-') || num.startsWith('WLT-BTW-') || num.startsWith('COIN-BTW-');
}

export const AdminDailyReportPanel: React.FC<AdminDailyReportPanelProps> = ({
  currentAdminUser,
  bills: localBillsProp,
  customers,
  onStartingBillUpdated
}) => {
  const todayKey = useMemo(() => getTodayISTDateKey(), []);
  const yesterdayKey = useMemo(() => getYesterdayISTDateKey(), []);

  // Daily Starting Bill Number config state
  const [activeConfig, setActiveConfig] = useState<DailyBillConfig>(() => {
    const stored = getStoredDailyBillConfig();
    if (stored) return stored;
    return {
      startingBillNumber: DEFAULT_STARTING_BILL_NUMBER,
      dateKey: getTodayISTDateKey(),
      updatedAt: ''
    };
  });
  const [billInput, setBillInput] = useState<string>(() => String(getActiveStartingBillNumber()));
  const [noteInput, setNoteInput] = useState<string>('');
  const [isSavingBill, setIsSavingBill] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [billLogs, setBillLogs] = useState<DailyBillConfig[]>(() => getStoredDailyBillLogs());

  // Cross-device activity data
  const [allBills, setAllBills] = useState<RedeemedBill[]>(() =>
    localBillsProp.length > 0 ? localBillsProp : getRedeemedBills()
  );
  const [allBtwEntries, setAllBtwEntries] = useState<BuildToWinEntry[]>(() =>
    getBuildToWinEntries()
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');

  // Selected report date & filters
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [subTab, setSubTab] = useState<DailySubTab>('scratches');
  const [searchQuery, setSearchQuery] = useState('');

  const syncAllData = async () => {
    setIsSyncing(true);
    try {
      const [remoteCfg, remoteLogs, activity] = await Promise.all([
        fetchRemoteDailyBillConfig(),
        fetchDailyBillLogs(),
        fetchCrossDeviceDailyActivity({
          localBills: getRedeemedBills(),
          localBillToWinEntries: getBuildToWinEntries()
        })
      ]);
      if (remoteCfg) {
        setActiveConfig(remoteCfg);
        setBillInput(String(remoteCfg.startingBillNumber));
      }
      setBillLogs(remoteLogs);
      setAllBills(activity.bills);
      setAllBtwEntries(activity.billToWinEntries);
      setLastSyncedAt(
        new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        })
      );
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    syncAllData();

    const onConfigUpdated = (e: Event) => {
      const detail = (e as CustomEvent<DailyBillConfig>).detail;
      if (detail) {
        setActiveConfig(detail);
        setBillInput(String(detail.startingBillNumber));
      }
    };
    const onBtwUpdated = () => {
      setAllBtwEntries(getBuildToWinEntries());
    };
    window.addEventListener(DAILY_BILL_CONFIG_EVENT, onConfigUpdated);
    window.addEventListener('ss_build_to_win_updated', onBtwUpdated);
    return () => {
      window.removeEventListener(DAILY_BILL_CONFIG_EVENT, onConfigUpdated);
      window.removeEventListener('ss_build_to_win_updated', onBtwUpdated);
    };
  }, []);

  useEffect(() => {
    if (localBillsProp.length > 0) {
      setAllBills((prev) => {
        const map = new Map<string, RedeemedBill>();
        prev.forEach((b) => map.set(b.billNumber.trim().toUpperCase(), b));
        localBillsProp.forEach((b) => map.set(b.billNumber.trim().toUpperCase(), b));
        return Array.from(map.values()).sort(
          (a, b) => new Date(b.redeemedAt).getTime() - new Date(a.redeemedAt).getTime()
        );
      });
    }
  }, [localBillsProp]);

  const handleSaveStartingBill = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);

    const parsed = parseInt(billInput.replace(/\D/g, ''), 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
      setSaveError('Please enter a valid positive bill number (e.g. 67800 or 68150).');
      return;
    }

    setIsSavingBill(true);
    try {
      const res = await saveDailyStartingBillNumber({
        startingBillNumber: parsed,
        dateKey: selectedDate || todayKey,
        updatedBy: currentAdminUser?.fullName || currentAdminUser?.username || 'Admin (7299399199)',
        note: noteInput.trim() || undefined
      });
      if (!res.success || !res.config) {
        setSaveError(res.error || 'Could not save starting bill number.');
        return;
      }
      setActiveConfig(res.config);
      setBillInput(String(res.config.startingBillNumber));
      setNoteInput('');
      setBillLogs((prev) => {
        const filtered = prev.filter((l) => l.dateKey !== res.config!.dateKey);
        return [res.config!, ...filtered].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
      });
      if (onStartingBillUpdated) onStartingBillUpdated(res.config.startingBillNumber);
      setSaveSuccess(
        res.syncedToCloud
          ? `Starting bill number #${res.config.startingBillNumber.toLocaleString()} saved for ${formatISTDateLabel(res.config.dateKey)} and synced live to all devices.`
          : `Starting bill number #${res.config.startingBillNumber.toLocaleString()} saved locally (will sync when online).`
      );
      setTimeout(() => setSaveSuccess(null), 6000);
    } finally {
      setIsSavingBill(false);
    }
  };

  // Helper to resolve customer name cleanly
  const resolveName = (phone?: string, fallback?: string): string => {
    if (fallback && fallback.trim() && fallback !== 'Valued Member') return fallback.trim();
    const clean = (phone || '').replace(/[^0-9]/g, '').slice(-10);
    if (clean) {
      const acct = customers.find(
        (c) => (c.whatsappNumber || '').replace(/[^0-9]/g, '').slice(-10) === clean
      );
      if (acct?.name) return acct.name;
      const fromHistory = getCustomerNameForPhone(clean);
      if (fromHistory) return fromHistory;
    }
    return clean ? `Member ${clean.slice(-4)}` : 'Walk-in Customer';
  };

  // Filtered records for selectedDate
  const dailyScratches = useMemo(() => {
    return allBills
      .filter((b) => toISTDateKey(b.redeemedAt) === selectedDate)
      .sort((a, b) => new Date(b.redeemedAt).getTime() - new Date(a.redeemedAt).getTime());
  }, [allBills, selectedDate]);

  const dailyGiftsEarned = useMemo(() => dailyScratches.filter(isGiftWon), [dailyScratches]);
  const dailyGiftsClaimed = useMemo(
    () => dailyGiftsEarned.filter((b) => b.claimed),
    [dailyGiftsEarned]
  );
  const dailyScratchTurnover = useMemo(
    () => dailyScratches.reduce((sum, b) => sum + (Number(b.billAmount) || 0), 0),
    [dailyScratches]
  );
  const uniqueScratchUsers = useMemo(() => {
    const s = new Set<string>();
    dailyScratches.forEach((b) => {
      const p = (b.customerPhone || '').replace(/[^0-9]/g, '').slice(-10);
      if (p) s.add(p);
    });
    return s.size;
  }, [dailyScratches]);

  const dailyBtwEntries = useMemo(() => {
    return allBtwEntries
      .filter((e) => {
        const key = toISTDateKey(e.submittedAt) || toISTDateKey(e.purchaseDate);
        return key === selectedDate;
      })
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }, [allBtwEntries, selectedDate]);

  const uniqueBtwUsers = useMemo(() => {
    const s = new Set<string>();
    dailyBtwEntries.forEach((e) => {
      const p = (e.customerPhone || '').replace(/[^0-9]/g, '').slice(-10);
      if (p) s.add(p);
    });
    return s.size;
  }, [dailyBtwEntries]);

  const dailyBtwCreditedTotal = useMemo(
    () => dailyBtwEntries.reduce((sum, e) => sum + (Number(e.billAmount) || 0), 0),
    [dailyBtwEntries]
  );
  const dailyBtwBillUploadCount = useMemo(
    () => dailyBtwEntries.filter((e) => !isBillToWinCoinTransfer(e)).length,
    [dailyBtwEntries]
  );
  const dailyBtwCoinTransferCount = useMemo(
    () => dailyBtwEntries.filter(isBillToWinCoinTransfer).length,
    [dailyBtwEntries]
  );

  // Prize breakdown summary for the selected date
  const prizeBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    dailyGiftsEarned.forEach((b) => {
      const name = b.prize?.name || 'Gift';
      map.set(name, (map.get(name) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [dailyGiftsEarned]);

  // Apply search query to active table
  const q = searchQuery.trim().toLowerCase();
  const visibleScratches = useMemo(() => {
    if (!q) return dailyScratches;
    return dailyScratches.filter((b) => {
      const name = resolveName(b.customerPhone, b.customerName).toLowerCase();
      return (
        b.billNumber.toLowerCase().includes(q) ||
        name.includes(q) ||
        (b.customerPhone || '').includes(q) ||
        (b.prize?.name || '').toLowerCase().includes(q)
      );
    });
  }, [dailyScratches, q, customers]);

  const visibleBtwEntries = useMemo(() => {
    if (!q) return dailyBtwEntries;
    return dailyBtwEntries.filter((e) => {
      const name = resolveName(e.customerPhone, e.customerName).toLowerCase();
      return (
        e.billNumber.toLowerCase().includes(q) ||
        name.includes(q) ||
        (e.customerPhone || '').includes(q) ||
        (e.billDetails || '').toLowerCase().includes(q)
      );
    });
  }, [dailyBtwEntries, q, customers]);

  const handleExportDailyCSV = () => {
    const rows: string[][] = [
      ['Type', 'Date', 'Time', 'Bill / Ref No', 'Customer Name', 'Phone', 'Bill Amount', 'Credited / Prize', 'Status']
    ];
    dailyScratches.forEach((b) => {
      rows.push([
        'Scratch & Win',
        selectedDate,
        formatISTTime(b.redeemedAt),
        b.billNumber,
        resolveName(b.customerPhone, b.customerName),
        b.customerPhone || '',
        String(b.billAmount || 0),
        b.prize?.name || 'Gift',
        b.claimed ? 'Claimed' : 'Pending'
      ]);
    });
    dailyBtwEntries.forEach((e) => {
      rows.push([
        isBillToWinCoinTransfer(e) ? 'Bill to Win (SS Coin)' : 'Bill to Win (Bill)',
        selectedDate,
        formatISTTime(e.submittedAt),
        e.billNumber,
        resolveName(e.customerPhone, e.customerName),
        e.customerPhone || '',
        String(e.originalBillAmount ?? e.billAmount),
        `Rs ${e.billAmount} Progress`,
        'Credited'
      ]);
    });
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ss-daily-report-${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedDateBillLog = billLogs.find((l) => l.dateKey === selectedDate);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. DAILY STARTING BILL NUMBER CONTROL CARD */}
      <section className="bg-slate-950 text-white rounded-3xl border border-slate-800 p-5 sm:p-7 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Hash className="w-5 h-5 text-amber-300 shrink-0" />
              <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                Daily Starting Bill Number
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              தினசரி தொடக்க பில் எண் — Scratch &amp; Win, Bill to Win, and Bill to Claim accept only bills at or above this number.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-700 rounded-2xl px-4 py-2.5 text-left sm:text-right shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Active Minimum Bill #
            </span>
            <span className="text-2xl font-black font-mono text-amber-300 tabular-nums">
              #{activeConfig.startingBillNumber.toLocaleString()}+
            </span>
            <span className="text-[10px] text-slate-400 block tabular-nums">
              Set for {formatISTDateLabel(activeConfig.dateKey)}
            </span>
          </div>
        </div>

        <form onSubmit={handleSaveStartingBill} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="input-daily-starting-bill" className="text-xs font-bold text-slate-300 block">
              Starting Bill Number for {formatISTDateLabel(selectedDate)}
            </label>
            <input
              id="input-daily-starting-bill"
              type="text"
              inputMode="numeric"
              value={billInput}
              onChange={(e) => setBillInput(e.target.value.replace(/\D/g, '').slice(0, 9))}
              placeholder="e.g. 67800"
              className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-white font-mono text-base font-black tabular-nums focus:outline-none"
            />
          </div>

          <div className="md:col-span-5 space-y-1.5">
            <label htmlFor="input-daily-bill-note" className="text-xs font-bold text-slate-300 block">
              Optional Note (குறிப்பு)
            </label>
            <input
              id="input-daily-bill-note"
              type="text"
              maxLength={200}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="e.g. Morning counter opening bill"
              className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-white text-sm focus:outline-none placeholder:text-slate-500"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              id="btn-save-daily-starting-bill"
              disabled={isSavingBill}
              className="w-full min-h-[46px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span>{isSavingBill ? 'Saving...' : 'Save & Sync Live'}</span>
            </button>
          </div>
        </form>

        {saveSuccess && (
          <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-700 text-emerald-200 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {saveError && (
          <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-700 text-rose-200 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}
      </section>

      {/* 2. DATE PICKER & REFRESH BAR */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-slate-700 mr-1">
            <Calendar className="w-4 h-4 text-[#E6007E]" />
            <span className="text-xs font-black uppercase tracking-wide">Report Date</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedDate(todayKey)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              selectedDate === todayKey
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(yesterdayKey)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              selectedDate === yesterdayKey
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Yesterday
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
            className="min-h-[38px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#E6007E]"
          />
          {selectedDateBillLog && (
            <span className="text-xs font-mono font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg tabular-nums">
              Start Bill: #{selectedDateBillLog.startingBillNumber.toLocaleString()}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {lastSyncedAt && (
            <span className="text-[11px] text-slate-400 font-medium hidden sm:inline tabular-nums">
              Synced {lastSyncedAt}
            </span>
          )}
          <button
            type="button"
            onClick={syncAllData}
            disabled={isSyncing}
            className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportDailyCSV}
            disabled={dailyScratches.length === 0 && dailyBtwEntries.length === 0}
            className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* 3. DAILY KPI SUMMARY CARDS (Scratches · Gifts Earned · Bill to Win Users · Bill to Win Value) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Daily Scratches</span>
            <Sparkles className="w-4 h-4 text-[#E6007E]" />
          </div>
          <p className="text-3xl font-black text-slate-900 font-mono tabular-nums">
            {dailyScratches.length}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {uniqueScratchUsers} unique customer{uniqueScratchUsers === 1 ? '' : 's'} · ₹{dailyScratchTurnover.toLocaleString('en-IN')} bills
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Gifts Earned</span>
            <Gift className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-black text-emerald-700 font-mono tabular-nums">
            {dailyGiftsEarned.length}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {dailyGiftsClaimed.length} handed over · {Math.max(0, dailyGiftsEarned.length - dailyGiftsClaimed.length)} pending
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Bill to Win Users</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-3xl font-black text-indigo-700 font-mono tabular-nums">
            {uniqueBtwUsers}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {dailyBtwEntries.length} total entr{dailyBtwEntries.length === 1 ? 'y' : 'ies'} ({dailyBtwBillUploadCount} bill · {dailyBtwCoinTransferCount} coin)
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Bill to Win Credited</span>
            <IndianRupee className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-3xl font-black text-slate-900 font-mono tabular-nums">
            ₹{dailyBtwCreditedTotal.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            Total progress added on {formatISTDateLabel(selectedDate)}
          </p>
        </div>
      </div>

      {/* Prize Breakdown Bar (if gifts earned on selected date) */}
      {prizeBreakdown.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            <span>Gifts Earned Breakdown ({formatISTDateLabel(selectedDate)})</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {prizeBreakdown.map(([prizeName, count]) => (
              <span
                key={prizeName}
                className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 flex items-center gap-1.5"
              >
                <span>{prizeName}</span>
                <span className="font-mono font-black text-[#E6007E] tabular-nums">×{count}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 4. DETAILED DAILY RECORDS TABS */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl w-full md:w-auto">
            <button
              type="button"
              onClick={() => setSubTab('scratches')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                subTab === 'scratches' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Scratches &amp; Gifts ({dailyScratches.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('bill_to_win')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                subTab === 'bill_to_win' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bill to Win ({dailyBtwEntries.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('bill_history')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                subTab === 'bill_history' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Start Bill History ({billLogs.length})
            </button>
          </div>

          {subTab !== 'bill_history' && (
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Bill #, Name, Phone..."
                className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#E6007E]"
              />
            </div>
          )}
        </div>

        {/* SUB-TAB 1: DAILY SCRATCHES & GIFTS EARNED */}
        {subTab === 'scratches' && (
          visibleScratches.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-1">
              <Gift className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">
                No scratches recorded for {formatISTDateLabel(selectedDate)}
              </p>
              <p className="text-xs text-slate-500">Pick another date or click Refresh to check latest cloud data.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                    <th className="py-2.5 pr-4 font-bold">Time</th>
                    <th className="py-2.5 pr-4 font-bold">Bill #</th>
                    <th className="py-2.5 pr-4 font-bold">Customer</th>
                    <th className="py-2.5 pr-4 font-bold text-right">Bill Amt</th>
                    <th className="py-2.5 pr-4 font-bold">Gift / Reward Won</th>
                    <th className="py-2.5 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleScratches.map((b) => (
                    <tr key={`${b.billNumber}-${b.redeemedAt}`} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 whitespace-nowrap text-slate-500 font-mono tabular-nums">
                        {formatISTTime(b.redeemedAt)}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap font-mono font-black text-slate-900 tabular-nums">
                        #{b.billNumber}
                      </td>
                      <td className="py-3 pr-4 min-w-[140px]">
                        <div className="font-bold text-slate-900">{resolveName(b.customerPhone, b.customerName)}</div>
                        {b.customerPhone && (
                          <div className="text-[11px] font-mono text-slate-500 tabular-nums">+91 {b.customerPhone}</div>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono font-bold text-slate-800 whitespace-nowrap tabular-nums">
                        ₹{Number(b.billAmount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 pr-4 font-bold text-[#E6007E]">
                        {b.prize?.name || 'Gift'}
                      </td>
                      <td className="py-3 whitespace-nowrap">
                        {b.claimed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                            <CheckCircle2 className="w-3 h-3" /> Claimed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                            <Clock className="w-3 h-3" /> Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* SUB-TAB 2: BILL TO WIN USAGE DETAILS */}
        {subTab === 'bill_to_win' && (
          visibleBtwEntries.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-1">
              <Trophy className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">
                No Bill to Win entries for {formatISTDateLabel(selectedDate)}
              </p>
              <p className="text-xs text-slate-500">Bill uploads and SS Coin transfers to Bill to Win appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                    <th className="py-2.5 pr-4 font-bold">Time</th>
                    <th className="py-2.5 pr-4 font-bold">Customer</th>
                    <th className="py-2.5 pr-4 font-bold">Bill / Ref #</th>
                    <th className="py-2.5 pr-4 font-bold">Source</th>
                    <th className="py-2.5 pr-4 font-bold text-right">Original Bill</th>
                    <th className="py-2.5 font-bold text-right">Progress Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleBtwEntries.map((entry) => {
                    const isCoin = isBillToWinCoinTransfer(entry);
                    return (
                      <tr key={entry.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 whitespace-nowrap text-slate-500 font-mono tabular-nums">
                          {formatISTTime(entry.submittedAt)}
                        </td>
                        <td className="py-3 pr-4 min-w-[140px]">
                          <div className="font-bold text-slate-900">
                            {resolveName(entry.customerPhone, entry.customerName)}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                            +91 {entry.customerPhone}
                          </div>
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap font-mono font-black text-slate-900 tabular-nums">
                          {entry.billNumber}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          {isCoin ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                              <Coins className="w-3 h-3" /> SS Coin Transfer
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[11px]">
                              <Receipt className="w-3 h-3" /> Bill Upload (50%)
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-right font-mono text-slate-600 whitespace-nowrap tabular-nums">
                          {typeof entry.originalBillAmount === 'number' && !isCoin
                            ? `₹${entry.originalBillAmount.toLocaleString('en-IN')}`
                            : '-'}
                        </td>
                        <td className="py-3 text-right font-mono font-black text-emerald-700 whitespace-nowrap tabular-nums">
                          +₹{Number(entry.billAmount || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* SUB-TAB 3: STARTING BILL NUMBER HISTORY */}
        {subTab === 'bill_history' && (
          billLogs.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-1">
              <Hash className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No starting bill logs yet</p>
              <p className="text-xs text-slate-500">Save a daily starting bill number above to start tracking daily history.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                    <th className="py-2.5 pr-4 font-bold">Date</th>
                    <th className="py-2.5 pr-4 font-bold">Starting Bill #</th>
                    <th className="py-2.5 pr-4 font-bold">Updated By</th>
                    <th className="py-2.5 pr-4 font-bold">Time</th>
                    <th className="py-2.5 font-bold">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {billLogs.map((log) => (
                    <tr key={log.dateKey} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 whitespace-nowrap font-bold text-slate-900">
                        {formatISTDateLabel(log.dateKey)}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap font-mono font-black text-amber-700 tabular-nums">
                        #{log.startingBillNumber.toLocaleString()}+
                      </td>
                      <td className="py-3 pr-4 text-slate-700">
                        {log.updatedBy || 'Admin'}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap font-mono text-slate-500 tabular-nums">
                        {formatISTTime(log.updatedAt)}
                      </td>
                      <td className="py-3 text-slate-500">
                        {log.note || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </div>
  );
};
