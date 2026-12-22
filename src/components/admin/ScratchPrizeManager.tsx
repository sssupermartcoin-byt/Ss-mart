import React, { useState, useEffect, useMemo } from 'react';
import {
  Gift,
  Trophy,
  Sparkles,
  Coins,
  Flame,
  PackageCheck,
  CupSoda,
  ShieldCheck,
  HeartHandshake,
  ShoppingBag,
  Award,
  Tag,
  Edit3,
  Trash2,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
  Users,
  Eye,
  EyeOff,
  RotateCcw,
  X,
  Check,
  Layers,
  Percent,
  Sliders,
  Sparkle
} from 'lucide-react';
import { Prize } from '../../types';
import {
  getStoredScratchPrizes,
  saveCustomScratchPrize,
  deleteCustomScratchPrize,
  resetScratchPrizesToDefaults,
  syncScratchPrizesWithServer,
  getPrizeRemainingQuota,
  getPrizeWinCount
} from '../../utils/prizeEngine';

// Icon Map for dynamic rendering
const ICON_COMPONENTS: Record<string, React.FC<{ className?: string }>> = {
  Gift,
  Trophy,
  Sparkles,
  Coins,
  Flame,
  PackageCheck,
  CupSoda,
  ShieldCheck,
  HeartHandshake,
  ShoppingBag,
  Award,
  Tag,
  Sparkle
};

const STANDARD_TIERS = [
  { key: 'ALL', label: 'All Slabs (அனைத்தும்)', min: 0, max: 99999 },
  { key: 'TIER_99_149', label: 'Tier 1: ₹99 - ₹149', min: 99, max: 149 },
  { key: 'TIER_150_299', label: 'Tier 2: ₹150 - ₹299', min: 150, max: 299 },
  { key: 'TIER_300_699', label: 'Tier 3: ₹300 - ₹699', min: 300, max: 699 },
  { key: 'TIER_700_999', label: 'Tier 4: ₹700 - ₹999', min: 700, max: 999 },
  { key: 'TIER_1000_1499', label: 'Tier 5: ₹1000 - ₹1499', min: 1000, max: 1499 },
  { key: 'TIER_1500_1999', label: 'Tier 6: ₹1500 - ₹1999', min: 1500, max: 1999 },
  { key: 'TIER_2000_PLUS', label: 'Tier 7: ₹2000 - ₹4999+ Super Tier', min: 2000, max: 99999 },
  { key: 'CUSTOM', label: 'Custom / Other Slabs', min: 0, max: 99999 }
];

const CATEGORY_OPTIONS = [
  'Loyalty Points',
  'Cooking & Spices',
  'Dairy & Cooking',
  'Personal Care',
  'Puja & Fragrance',
  'Home & Hygiene',
  'Beverages',
  'Sweets & Desserts',
  'Floor & Surface Cleaner',
  'Personal Hygiene',
  'Notice',
  'Mega Bumper Gift',
  'Special Voucher'
];

interface ScratchPrizeManagerProps {
  onPrizeUpdated?: () => void;
}

export const ScratchPrizeManager: React.FC<ScratchPrizeManagerProps> = ({ onPrizeUpdated }) => {
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedTier, setSelectedTier] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'quota_exhausted' | 'unlimited'>('all');

  // Modal State for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [currentEditPrize, setCurrentEditPrize] = useState<Partial<Prize>>({
    name: '',
    tamilName: '',
    category: 'Cooking & Spices',
    description: '',
    tamilDescription: '',
    tag: '₹99 - ₹149 Tier',
    minAmount: 99,
    maxAmount: 149,
    iconName: 'Gift',
    pointsReward: undefined,
    maxWinners: 20, // Default 20 winners quota
    winProbability: 50,
    isActive: true,
    tierKey: 'TIER_99_149'
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Quick message helper
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  // Load and sync prizes
  const loadPrizes = async (forceSync = false) => {
    setIsLoading(true);
    try {
      if (forceSync) {
        const synced = await syncScratchPrizesWithServer();
        setPrizes(synced);
        showToast('Scratch prizes synced permanently with server database! (நிரந்தரமாக ஒத்திசைக்கப்பட்டது)');
      } else {
        const stored = getStoredScratchPrizes();
        setPrizes(stored);
        // Background sync to ensure freshest data
        syncScratchPrizesWithServer().then((latest) => {
          setPrizes(latest);
        });
      }
    } catch {
      setPrizes(getStoredScratchPrizes());
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPrizes();
  }, []);

  // Filtered prizes list
  const filteredPrizes = useMemo(() => {
    return prizes.filter((prize) => {
      // Tier filter
      if (selectedTier !== 'ALL') {
        if (selectedTier === 'CUSTOM') {
          const isStandard = STANDARD_TIERS.some(
            (t) => t.key !== 'ALL' && t.key !== 'CUSTOM' && t.key === prize.tierKey
          );
          if (isStandard) return false;
        } else if (prize.tierKey !== selectedTier) {
          const tierObj = STANDARD_TIERS.find((t) => t.key === selectedTier);
          if (tierObj) {
            const matchesAmount = prize.minAmount >= tierObj.min && prize.minAmount <= tierObj.max;
            if (!matchesAmount) return false;
          } else {
            return false;
          }
        }
      }

      // Status filter
      if (statusFilter === 'active' && prize.isActive === false) return false;
      const quota = getPrizeRemainingQuota(prize);
      if (statusFilter === 'quota_exhausted' && !quota.isExhausted) return false;
      if (statusFilter === 'unlimited' && !quota.isUnlimited) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = prize.name.toLowerCase().includes(q);
        const matchesTamil = (prize.tamilName || '').toLowerCase().includes(q);
        const matchesCategory = prize.category.toLowerCase().includes(q);
        const matchesDesc = (prize.description || '').toLowerCase().includes(q);
        if (!matchesName && !matchesTamil && !matchesCategory && !matchesDesc) return false;
      }

      return true;
    });
  }, [prizes, selectedTier, statusFilter, searchQuery]);

  // KPIs
  const kpiStats = useMemo(() => {
    let totalWins = 0;
    let quotaExhaustedCount = 0;
    let limitedQuotaCount = 0;
    let unlimitedCount = 0;

    prizes.forEach((p) => {
      const quota = getPrizeRemainingQuota(p);
      totalWins += quota.currentWins;
      if (quota.isUnlimited) {
        unlimitedCount++;
      } else {
        limitedQuotaCount++;
        if (quota.isExhausted) {
          quotaExhaustedCount++;
        }
      }
    });

    return {
      totalPrizes: prizes.length,
      totalWins,
      quotaExhaustedCount,
      limitedQuotaCount,
      unlimitedCount
    };
  }, [prizes]);

  // Open modal to add new prize
  const handleOpenAddModal = () => {
    setModalMode('add');
    setCurrentEditPrize({
      name: '',
      tamilName: '',
      category: 'Cooking & Spices',
      description: '',
      tamilDescription: '',
      tag: '₹99 - ₹149 Tier',
      minAmount: 99,
      maxAmount: 149,
      iconName: 'Gift',
      pointsReward: undefined,
      maxWinners: 20, // "athaa prize evaloo peruku varanum"
      winProbability: 50,
      isActive: true,
      tierKey: 'TIER_99_149'
    });
    setIsModalOpen(true);
  };

  // Open modal to edit existing prize
  const handleOpenEditModal = (prize: Prize) => {
    setModalMode('edit');
    setCurrentEditPrize({ ...prize });
    setIsModalOpen(true);
  };

  // Auto-translate English prize name into Tamil
  const handleAutoTranslate = async () => {
    if (!currentEditPrize.name || !currentEditPrize.name.trim()) {
      showToast('Please enter an English prize name first!', 'error');
      return;
    }

    setIsTranslating(true);
    try {
      const res = await fetch(`/api/translate?q=${encodeURIComponent(currentEditPrize.name.trim())}`);
      const data = await res.json();
      if (data.translated) {
        setCurrentEditPrize((prev) => ({
          ...prev,
          tamilName: data.translated
        }));
        showToast('Tamil translation auto-generated! (தமிழ் பெயர் உருவாக்கப்பட்டது)');
      }
    } catch {
      showToast('Could not auto-translate. You can enter Tamil name manually.', 'error');
    } finally {
      setIsTranslating(false);
    }
  };

  // Save prize handler
  const handleSavePrize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentEditPrize.name || !currentEditPrize.name.trim()) {
      showToast('Prize name is required!', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const saved = await saveCustomScratchPrize(currentEditPrize as any);
      setPrizes((prev) => {
        const idx = prev.findIndex((p) => p.id === saved.id);
        if (idx >= 0) {
          const clone = [...prev];
          clone[idx] = saved;
          return clone;
        }
        return [saved, ...prev];
      });

      setIsModalOpen(false);
      showToast(
        modalMode === 'add'
          ? `New prize "${saved.name}" added permanently! Quota: ${saved.maxWinners ? `${saved.maxWinners} winners` : 'Unlimited'}`
          : `Prize "${saved.name}" updated permanently! (நிரந்தரமாக சேமிக்கப்பட்டது)`
      );
      onPrizeUpdated?.();
    } catch (err: any) {
      showToast(`Error saving prize: ${err.message}`, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Quick Quota Adjuster (e.g. increase winners quota directly from card)
  const handleQuickAdjustQuota = async (prize: Prize, delta: number) => {
    const currentMax = Number(prize.maxWinners) || 0;
    const newMax = Math.max(0, currentMax + delta);
    try {
      const updated = await saveCustomScratchPrize({
        ...prize,
        maxWinners: newMax
      });
      setPrizes((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(
        `Quota for "${prize.name}" adjusted to ${newMax > 0 ? `${newMax} winners` : 'Unlimited'}!`
      );
      onPrizeUpdated?.();
    } catch (err: any) {
      showToast(`Failed to update quota: ${err.message}`, 'error');
    }
  };

  // Toggle active/inactive status
  const handleToggleActive = async (prize: Prize) => {
    const nextState = prize.isActive === false ? true : false;
    try {
      const updated = await saveCustomScratchPrize({
        ...prize,
        isActive: nextState
      });
      setPrizes((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(
        `Prize "${prize.name}" is now ${nextState ? 'ACTIVE (செயலில்)' : 'PAUSED (நிறுத்தப்பட்டது)'}`
      );
      onPrizeUpdated?.();
    } catch (err: any) {
      showToast(`Failed to toggle status: ${err.message}`, 'error');
    }
  };

  // Delete prize permanently
  const handleDeletePrize = async (prize: Prize) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete prize: "${prize.name}"?\n\nஇந்த பரிசை நிரந்தரமாக நீக்க விரும்புகிறீர்களா?`
    );
    if (!confirmDelete) return;

    try {
      await deleteCustomScratchPrize(prize.id);
      setPrizes((prev) => prev.filter((p) => p.id !== prize.id));
      showToast(`Prize "${prize.name}" deleted permanently.`);
      onPrizeUpdated?.();
    } catch (err: any) {
      showToast(`Failed to delete prize: ${err.message}`, 'error');
    }
  };

  // Reset to factory defaults
  const handleResetDefaults = async () => {
    const confirmReset = window.confirm(
      'Reset all scratch prizes to system defaults?\n\nஎச்சரிக்கை: நீங்கள் மாற்றிய அனைத்து பரிசு அமைப்புகளும் தொழிற்சாலை இயல்புநிலைக்கு (Factory Defaults) மீட்டமைக்கப்படும். தொடரலாமா?'
    );
    if (!confirmReset) return;

    setIsLoading(true);
    try {
      const resetList = await resetScratchPrizesToDefaults();
      setPrizes(resetList);
      showToast('All scratch card prizes reset to system defaults! (மீட்டமைக்கப்பட்டது)');
      onPrizeUpdated?.();
    } catch (err: any) {
      showToast(`Reset failed: ${err.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Sync tier presets when tierKey changes in modal
  const handleSlabPresetSelect = (tierKey: string) => {
    const found = STANDARD_TIERS.find((t) => t.key === tierKey);
    if (found && found.key !== 'ALL' && found.key !== 'CUSTOM') {
      setCurrentEditPrize((prev) => ({
        ...prev,
        tierKey: found.key,
        tag: found.label.split(':')[1]?.trim() || found.label,
        minAmount: found.min,
        maxAmount: found.max
      }));
    } else {
      setCurrentEditPrize((prev) => ({
        ...prev,
        tierKey: 'CUSTOM'
      }));
    }
  };

  return (
    <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-3 animate-bounce transition-all ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
              : 'bg-rose-50 text-rose-900 border-rose-300'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="text-xs sm:text-sm font-bold">{notification.message}</span>
        </div>
      )}

      {/* Header & Subtitle */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-fuchsia-100 text-fuchsia-700 flex items-center justify-center shadow-inner">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <span>Scratch Card Prize Control &amp; Winner Quota Manager</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-fuchsia-100 text-fuchsia-800 font-bold">
                  Permanent Store
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                பரிசு விவரங்களை திருத்தவும், புதிய பரிசுகள் சேர்க்கவும், மற்றும் ஒவ்வொரு பரிசுக்கும் அதிகபட்ச வெற்றியாளர்கள் எண்ணிக்கையை (Winner Quota) நிரந்தரமாக நிர்ணயிக்கவும்.
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => loadPrizes(true)}
            disabled={isLoading}
            className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Refresh & Sync from Server"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-fuchsia-600' : ''}`} />
            <span className="hidden sm:inline">Sync Server</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={isLoading}
            className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            title="Reset to Factory Defaults"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex-1 sm:flex-initial py-2.5 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-md shadow-fuchsia-200 hover:from-fuchsia-700 hover:to-pink-700 transition-all text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add New Prize (புதிய பரிசு)</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Total Prizes
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-slate-900 font-mono">{kpiStats.totalPrizes}</span>
            <span className="text-[10px] text-slate-400 font-medium">configured</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
            Total Won to Date
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-emerald-900 font-mono">{kpiStats.totalWins}</span>
            <span className="text-[10px] text-emerald-700 font-medium">scratch redemptions</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80">
          <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
            Limited Quotas
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-amber-900 font-mono">{kpiStats.limitedQuotaCount}</span>
            <span className="text-[10px] text-amber-700 font-medium">with winner limits</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80">
          <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider block">
            Quota Exhausted
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-rose-900 font-mono">
              {kpiStats.quotaExhaustedCount}
            </span>
            <span className="text-[10px] text-rose-700 font-medium">prizes finished</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search prizes by name, Tamil name, or category..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-fuchsia-500 bg-white"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({prizes.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'active'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-emerald-800'
            }`}
          >
            Active Only
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('quota_exhausted')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'quota_exhausted'
                ? 'bg-white text-rose-800 shadow-xs'
                : 'text-slate-600 hover:text-rose-800'
            }`}
          >
            Quota Finished ({kpiStats.quotaExhaustedCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('unlimited')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'unlimited'
                ? 'bg-white text-indigo-800 shadow-xs'
                : 'text-slate-600 hover:text-indigo-800'
            }`}
          >
            Unlimited ({kpiStats.unlimitedCount})
          </button>
        </div>
      </div>

      {/* Bill Slab Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none border-b border-slate-100">
        {STANDARD_TIERS.map((tier) => (
          <button
            key={tier.key}
            type="button"
            onClick={() => setSelectedTier(tier.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
              selectedTier === tier.key
                ? 'bg-fuchsia-600 text-white shadow-xs shadow-fuchsia-200'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            {tier.label}
          </button>
        ))}
      </div>

      {/* Prize Cards List */}
      {filteredPrizes.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-slate-50 border border-slate-200">
          <Gift className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-base font-bold text-slate-700">No prizes match the selected criteria</p>
          <p className="text-xs text-slate-400 mt-1">Try changing filters or add a new scratch card prize</p>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-fuchsia-600 text-white text-xs font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Prize</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredPrizes.map((prize) => {
            const quota = getPrizeRemainingQuota(prize);
            const IconComp = ICON_COMPONENTS[prize.iconName] || Gift;
            const progressPercent = quota.isUnlimited
              ? 0
              : Math.min(100, Math.round((quota.currentWins / quota.maxWinners) * 100));

            return (
              <div
                key={prize.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4 relative ${
                  prize.isActive === false
                    ? 'bg-slate-50/60 border-slate-200 opacity-75'
                    : quota.isExhausted
                    ? 'bg-rose-50/30 border-rose-200 shadow-xs'
                    : 'bg-white border-slate-200/90 shadow-xs hover:shadow-md hover:border-fuchsia-200'
                }`}
              >
                {/* Top Badges & Icon */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                        prize.isActive === false
                          ? 'bg-slate-200 text-slate-500'
                          : quota.isExhausted
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-fuchsia-100 text-fuchsia-700'
                      }`}
                    >
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {prize.tag || `₹${prize.minAmount}-${prize.maxAmount}`}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          {prize.category}
                        </span>
                      </div>
                      <h3 className="font-black text-slate-900 text-sm mt-0.5 line-clamp-1">
                        {prize.name}
                      </h3>
                      {prize.tamilName && (
                        <p className="text-xs text-fuchsia-700 font-bold line-clamp-1">
                          {prize.tamilName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Active Toggle Switch */}
                  <button
                    type="button"
                    onClick={() => handleToggleActive(prize)}
                    className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      prize.isActive !== false
                        ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                        : 'text-slate-400 bg-slate-100 hover:bg-slate-200'
                    }`}
                    title={prize.isActive !== false ? 'Click to pause prize' : 'Click to activate prize'}
                  >
                    {prize.isActive !== false ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <EyeOff className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Description */}
                <div className="text-xs text-slate-500 line-clamp-2">
                  {prize.description || prize.tamilDescription || 'Special surprise reward for customer.'}
                </div>

                {/* Quota & Probability Card */}
                {/* "athaa prize evaloo peruku varanum" */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>Winner Quota (எத்தனை பேருக்கு):</span>
                    </span>
                    <span
                      className={`font-black font-mono text-xs px-2 py-0.5 rounded-md ${
                        quota.isUnlimited
                          ? 'bg-blue-100 text-blue-800'
                          : quota.isExhausted
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {quota.isUnlimited
                        ? '♾️ Unlimited'
                        : `${quota.currentWins} / ${quota.maxWinners} won`}
                    </span>
                  </div>

                  {/* Quota Progress Bar */}
                  {!quota.isUnlimited && (
                    <div className="space-y-1">
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            quota.isExhausted ? 'bg-rose-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-500">
                          {quota.isExhausted ? (
                            <strong className="text-rose-600 font-bold">
                              ⚠️ Quota Finished (முடிந்தது)
                            </strong>
                          ) : (
                            <strong className="text-emerald-700 font-bold">
                              ✓ {quota.remaining} slots remaining
                            </strong>
                          )}
                        </span>
                        <span className="text-slate-400 font-mono">{progressPercent}%</span>
                      </div>
                    </div>
                  )}

                  {/* Probability & Bonus Points Tag */}
                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60">
                    <span className="text-slate-500 flex items-center gap-1 font-medium">
                      <Percent className="w-3 h-3 text-slate-400" />
                      Chance Weight: <strong>{prize.winProbability || 50}%</strong>
                    </span>
                    {prize.pointsReward ? (
                      <span className="text-amber-700 font-bold flex items-center gap-1">
                        <Coins className="w-3 h-3" />
                        +{prize.pointsReward} Points
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        Bill: ₹{prize.minAmount} - {prize.maxAmount >= 99999 ? 'Above' : `₹${prize.maxAmount}`}
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  {/* Quick Quota Adjuster (+5 / -5) */}
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-bold">Quota:</span>
                    <button
                      type="button"
                      onClick={() => handleQuickAdjustQuota(prize, 5)}
                      className="px-2 py-1 rounded-md bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-[10px] font-black text-slate-700 transition-all cursor-pointer"
                      title="Add 5 more winner slots"
                    >
                      +5
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdjustQuota(prize, 10)}
                      className="px-2 py-1 rounded-md bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-[10px] font-black text-slate-700 transition-all cursor-pointer"
                      title="Add 10 more winner slots"
                    >
                      +10
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdjustQuota(prize, -5)}
                      disabled={quota.isUnlimited || Number(prize.maxWinners) <= 0}
                      className="px-1.5 py-1 rounded-md bg-slate-100 hover:bg-rose-100 hover:text-rose-800 text-[10px] font-black text-slate-700 transition-all cursor-pointer disabled:opacity-40"
                      title="Reduce 5 winner slots"
                    >
                      -5
                    </button>
                  </div>

                  {/* Edit and Delete Buttons */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(prize)}
                      className="p-2 rounded-xl bg-fuchsia-50 text-fuchsia-700 hover:bg-fuchsia-100 transition-all text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="Edit Prize Details"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span className="text-xs">Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeletePrize(prize)}
                      className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-all cursor-pointer"
                      title="Delete Prize Permanently"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== ADD / EDIT PRIZE MODAL ==================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-6 animate-scaleUp">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
                  <Gift className="w-5 h-5 text-fuchsia-600" />
                  <span>
                    {modalMode === 'add'
                      ? 'Add New Scratch Card Prize (புதிய பரிசு)'
                      : 'Edit Prize Details & Quota (பரிசு திருத்துதல்)'}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  நிரந்தரமாக சேமிக்கப்படும் (Saved permanently into database and scratch algorithm)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSavePrize} className="space-y-5">
              {/* Prize Name & Tamil Translation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800">
                    Prize Name (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={currentEditPrize.name || ''}
                    onChange={(e) =>
                      setCurrentEditPrize((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. Swastik 100g Ghee or Prestige Cooker"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-fuchsia-500 bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800">
                      Prize Name (Tamil - தமிழ்ப் பெயர்)
                    </label>
                    <button
                      type="button"
                      onClick={handleAutoTranslate}
                      disabled={isTranslating || !currentEditPrize.name}
                      className="text-[10px] font-bold text-fuchsia-600 hover:text-fuchsia-800 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{isTranslating ? 'Translating...' : 'Auto-Translate'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={currentEditPrize.tamilName || ''}
                    onChange={(e) =>
                      setCurrentEditPrize((prev) => ({ ...prev, tamilName: e.target.value }))
                    }
                    placeholder="எ.கா: ஸ்வஸ்திக் பசு நெய் 100 கிராம்"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-fuchsia-500 bg-white font-medium"
                  />
                </div>
              </div>

              {/* Bill Slab Selection & Custom Range */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 block">
                  Bill Amount Slab (பில் தொகை அடுக்கு)
                </span>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {STANDARD_TIERS.filter((t) => t.key !== 'ALL').map((tier) => (
                    <button
                      key={tier.key}
                      type="button"
                      onClick={() => handleSlabPresetSelect(tier.key)}
                      className={`p-2 rounded-xl text-left border text-xs font-bold transition-all cursor-pointer ${
                        currentEditPrize.tierKey === tier.key
                          ? 'bg-fuchsia-600 text-white border-fuchsia-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="truncate">{tier.label.split(':')[0]}</div>
                      <div className="text-[10px] opacity-80 truncate">
                        {tier.key === 'CUSTOM' ? 'Custom Range' : `₹${tier.min} - ₹${tier.max}`}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">Min Bill Amount (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={currentEditPrize.minAmount ?? 99}
                      onChange={(e) =>
                        setCurrentEditPrize((prev) => ({
                          ...prev,
                          minAmount: Number(e.target.value)
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">Max Bill Amount (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={currentEditPrize.maxAmount ?? 99999}
                      onChange={(e) =>
                        setCurrentEditPrize((prev) => ({
                          ...prev,
                          maxAmount: Number(e.target.value)
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* WINNER QUOTA SECTION ("athaa prize evaloo peruku varanum") */}
              <div className="bg-gradient-to-br from-fuchsia-50/80 to-pink-50/50 p-4 sm:p-5 rounded-2xl border border-fuchsia-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-fuchsia-900 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-fuchsia-700" />
                    <span>Winner Quota: இந்த பரிசு எத்தனை பேருக்கு கிடைக்க வேண்டும்? *</span>
                  </span>
                  <span className="text-[11px] font-bold text-fuchsia-700 font-mono">
                    {Number(currentEditPrize.maxWinners) > 0
                      ? `${currentEditPrize.maxWinners} Customers`
                      : '♾️ Unlimited'}
                  </span>
                </div>

                <p className="text-[11px] text-slate-600 leading-relaxed">
                  குறிப்பிட்ட எண்ணிக்கையை உள்ளிட்டால், சரியாக அத்தனை வாடிக்கையாளர்கள் ஸ்கிராட்ச் செய்து வென்ற பிறகு, இந்த பரிசு தானாக நிறுத்தப்படும் (Quota Exhausted). வரம்பில்லாமல் கிடைக்க <strong>0</strong> என உள்ளிடவும்.
                </p>

                {/* Preset Buttons for Quick Choice */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[5, 10, 20, 50, 100].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() =>
                        setCurrentEditPrize((prev) => ({ ...prev, maxWinners: num }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        Number(currentEditPrize.maxWinners) === num
                          ? 'bg-fuchsia-600 text-white border-fuchsia-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {num} Winners
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentEditPrize((prev) => ({ ...prev, maxWinners: 0 }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      !currentEditPrize.maxWinners || Number(currentEditPrize.maxWinners) === 0
                        ? 'bg-fuchsia-600 text-white border-fuchsia-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    ♾️ Unlimited (வரம்பற்றது)
                  </button>
                </div>

                {/* Number Input Field */}
                <div className="pt-1">
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      value={currentEditPrize.maxWinners ?? 0}
                      onChange={(e) =>
                        setCurrentEditPrize((prev) => ({
                          ...prev,
                          maxWinners: Math.max(0, Number(e.target.value))
                        }))
                      }
                      placeholder="0 = Unlimited winners"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-fuchsia-200 text-sm font-black font-mono bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      {Number(currentEditPrize.maxWinners) > 0 ? 'Winners Limit' : 'Unlimited'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Category, Icon & Win Probability */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Category */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800">Category (பிரிவு)</label>
                  <select
                    value={currentEditPrize.category || 'Cooking & Spices'}
                    onChange={(e) =>
                      setCurrentEditPrize((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Icon Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800">Icon (சின்னம்)</label>
                  <select
                    value={currentEditPrize.iconName || 'Gift'}
                    onChange={(e) =>
                      setCurrentEditPrize((prev) => ({ ...prev, iconName: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
                  >
                    {Object.keys(ICON_COMPONENTS).map((icon) => (
                      <option key={icon} value={icon}>
                        {icon}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Win Probability Slider / Weight */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800">
                      Chance Weight ({currentEditPrize.winProbability || 50}%)
                    </label>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={100}
                    value={currentEditPrize.winProbability || 50}
                    onChange={(e) =>
                      setCurrentEditPrize((prev) => ({
                        ...prev,
                        winProbability: Number(e.target.value)
                      }))
                    }
                    className="w-full accent-fuchsia-600 mt-2"
                  />
                </div>
              </div>

              {/* Bonus Points Reward (if loyalty points) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  Wallet Bonus Points (வாலட் புள்ளிகள் - Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={currentEditPrize.pointsReward ?? ''}
                  onChange={(e) =>
                    setCurrentEditPrize((prev) => ({
                      ...prev,
                      pointsReward: e.target.value ? Number(e.target.value) : undefined
                    }))
                  }
                  placeholder="e.g. 10, 20, 50, 100 points (leave blank if physical item gift)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono bg-white text-slate-800"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">Description (விவரம்)</label>
                <textarea
                  rows={2}
                  value={currentEditPrize.description || ''}
                  onChange={(e) =>
                    setCurrentEditPrize((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="e.g. Pure rich traditional Swastik Cow Ghee 100g pack"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
                />
              </div>

              {/* Active Toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isActiveCheck"
                  checked={currentEditPrize.isActive !== false}
                  onChange={(e) =>
                    setCurrentEditPrize((prev) => ({ ...prev, isActive: e.target.checked }))
                  }
                  className="w-4 h-4 rounded-md accent-fuchsia-600 cursor-pointer"
                />
                <label htmlFor="isActiveCheck" className="text-xs font-bold text-slate-700 cursor-pointer">
                  Active (இந்த பரிசு ஸ்கிராட்ச் கார்டில் வாடிக்கையாளர்களுக்கு கிடைக்க வேண்டும்)
                </label>
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Cancel (ரத்து)
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white font-black text-xs shadow-md shadow-fuchsia-200 hover:from-fuchsia-700 hover:to-pink-700 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving permanently...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>
                        {modalMode === 'add'
                          ? 'Add Prize Permanently (நிரந்தரமாக சேமி)'
                          : 'Save Changes (மாற்றங்களை சேமி)'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
