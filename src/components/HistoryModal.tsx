import React, { useState, useMemo } from 'react';
import { RedeemedBill, CustomerAccount, EarnedBillRecord } from '../types';
import { clearRedeemedBills, getEarnedBills, getCurrentCustomer } from '../utils/prizeEngine';
import {
  X,
  History,
  Trash2,
  Gift,
  Coins,
  Wallet,
  WifiOff,
  CheckCircle2,
  Search,
  Receipt,
  ArrowRight,
  Calendar,
  Clock,
  Sparkles,
  MessageCircle,
  Copy,
  Check,
  ExternalLink,
  Trophy,
  PartyPopper,
  Filter,
  Tag
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  bills: RedeemedBill[];
  onRefresh: () => void;
  customer?: CustomerAccount | null;
  onOpenWallet?: () => void;
  onStartScratch?: () => void;
}

// Formats ISO date into human-readable date, time, and relative duration
function formatWonDate(isoString: string): { fullDate: string; time: string; relative: string } {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return { fullDate: isoString, time: '', relative: '' };

    const fullDate = d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });

    const time = d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    const now = Date.now();
    const diffMs = now - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    let relative = '';
    if (diffMins < 2) relative = 'Just now';
    else if (diffMins < 60) relative = `${diffMins}m ago`;
    else if (diffHours < 24) relative = `${diffHours}h ago`;
    else if (diffDays === 1) relative = 'Yesterday';
    else if (diffDays < 30) relative = `${diffDays}d ago`;
    else relative = fullDate;

    return { fullDate, time, relative };
  } catch {
    return { fullDate: isoString, time: '', relative: '' };
  }
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  bills,
  onRefresh,
  customer,
  onOpenWallet,
  onStartScratch
}) => {
  const isOnline = useOnlineStatus();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'scratch' | 'points' | 'all'>('scratch');
  const [scope, setScope] = useState<'my' | 'all'>('my');
  const [selectedBillForVoucher, setSelectedBillForVoucher] = useState<RedeemedBill | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const earnedBills = useMemo(() => {
    return getEarnedBills();
  }, [isOpen]);

  const activeCustomer = customer || getCurrentCustomer();
  const customerPhone = activeCustomer?.whatsappNumber ? activeCustomer.whatsappNumber.replace(/[^0-9]/g, '') : '';

  // Determine user's bills vs all bills
  const userScratchBills = useMemo(() => {
    if (!customerPhone) return bills;
    return bills.filter((b) => {
      const cleanBillPhone = (b.customerPhone || '').replace(/[^0-9]/g, '');
      return cleanBillPhone === customerPhone;
    });
  }, [bills, customerPhone]);

  // Current working set of scratch bills based on scope
  const targetScratchBills = useMemo(() => {
    if (scope === 'my' && customerPhone) {
      return userScratchBills;
    }
    return bills;
  }, [scope, customerPhone, userScratchBills, bills]);

  // Filter bills by search query
  const filteredScratchBills = useMemo(() => {
    let list = targetScratchBills;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      list = list.filter((b) => {
        const { fullDate, time, relative } = formatWonDate(b.redeemedAt);
        return (
          b.billNumber.toLowerCase().includes(term) ||
          b.prize.name.toLowerCase().includes(term) ||
          (b.prize.category && b.prize.category.toLowerCase().includes(term)) ||
          (b.prize.tag && b.prize.tag.toLowerCase().includes(term)) ||
          fullDate.toLowerCase().includes(term) ||
          time.toLowerCase().includes(term) ||
          relative.toLowerCase().includes(term) ||
          (b.customerPhone && b.customerPhone.includes(term))
        );
      });
    }

    // Sort newest first
    return [...list].sort((a, b) => new Date(b.redeemedAt).getTime() - new Date(a.redeemedAt).getTime());
  }, [targetScratchBills, searchTerm]);

  // Filter earned bills
  const filteredEarnedBills = useMemo(() => {
    let list = earnedBills;
    if (scope === 'my' && customerPhone) {
      list = list.filter((eb) => (eb.customerPhone || '').replace(/[^0-9]/g, '') === customerPhone);
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      list = list.filter(
        (eb) =>
          eb.billNumber.toLowerCase().includes(term) ||
          (eb.customerPhone && eb.customerPhone.includes(term))
      );
    }
    return [...list].sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }, [earnedBills, searchTerm, scope, customerPhone]);

  const currentPoints = activeCustomer?.points || 0;
  const cashEquivalent = ((currentPoints / 1000) * 100).toFixed(2);

  // Scratch cards summary statistics
  const totalScratchCards = targetScratchBills.length;
  const totalPointsFromScratch = useMemo(() => {
    return targetScratchBills.reduce((acc, curr) => acc + (curr.prize.pointsReward || 0), 0);
  }, [targetScratchBills]);

  const handleCopyToken = (token: string) => {
    navigator.clipboard.writeText(token);
    setCopiedToken(token);
    setTimeout(() => {
      setCopiedToken(null);
    }, 2000);
  };

  const handleSendToWhatsApp = (bill: RedeemedBill) => {
    const { fullDate, time } = formatWonDate(bill.redeemedAt);
    const storeNumber = '917299399199';
    const message = encodeURIComponent(
      `🎉 *SS SUPER MARKET - SCRATCH & WIN VOUCHER CLAIM*\n\n` +
      `📅 *Date Won:* ${fullDate} at ${time}\n` +
      `🎁 *Prize Won:* ${bill.prize.name}\n` +
      `🧾 *Bill Number:* #${bill.billNumber}\n` +
      `💰 *Bill Amount:* ₹${bill.billAmount}\n` +
      `🎟️ *Voucher Token:* SS-${bill.billNumber}\n` +
      (bill.customerPhone ? `📱 *Customer Phone:* +91 ${bill.customerPhone}\n\n` : `\n`) +
      `வணக்கம் SS Super Market, இந்த பில்லில் நான் வென்ற பரிசை பெற்றுக்கொள்ள விரும்புகிறேன். நன்றி!`
    );
    window.open(`https://wa.me/${storeNumber}?text=${message}`, '_blank');
  };

  if (!isOpen) return null;

  const handleClear = () => {
    if (
      confirm(
        'Are you sure you want to clear all redeemed bill records? This will allow previously entered bill numbers to be used again for testing.'
      )
    ) {
      clearRedeemedBills();
      onRefresh();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white w-full max-w-2xl rounded-[2rem] shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 via-white to-pink-50/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-rose-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-fuchsia-200">
              <Gift className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                  Past Scratch Card Results
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-200">
                  பரிசு வரலாறு
                </span>
                {!isOnline && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                    <WifiOff className="w-3 h-3" />
                    <span>Offline</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                View winning dates, prizes won, and official voucher tokens
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scratch Summary Bento Card */}
        <div className="mx-4 sm:mx-5 mt-3.5 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-fuchsia-500/10 via-rose-500/10 to-amber-500/15 border border-fuchsia-200/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Left: Quick Stats */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm sm:text-base font-black text-slate-900 font-mono">
                    {totalScratchCards} {totalScratchCards === 1 ? 'Scratch Card' : 'Scratch Cards'} Won
                  </span>
                  {totalPointsFromScratch > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-200/70 text-amber-950 font-bold text-[10px] font-mono">
                      +{totalPointsFromScratch} SS Coins
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 font-medium">
                  {customerPhone ? (
                    <span>Account: <strong className="font-mono text-fuchsia-700">+91 {customerPhone}</strong></span>
                  ) : (
                    <span>All verified customer prize redemptions</span>
                  )}
                </p>
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2">
              {onOpenWallet && activeCustomer && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWallet();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Wallet className="w-3.5 h-3.5 text-amber-600" />
                  <span>Wallet (₹{cashEquivalent})</span>
                </button>
              )}

              {onStartScratch && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartScratch();
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-rose-600 hover:from-fuchsia-700 hover:to-rose-700 text-white font-black text-xs transition-all flex items-center gap-1 cursor-pointer shadow-xs active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Scratch New Bill</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="px-4 sm:px-5 pt-3 pb-2 space-y-2.5 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by Prize name, Date, or Bill Number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-fuchsia-500 transition-colors"
              />
            </div>

            {/* User Scope Toggle if customer is logged in */}
            {customerPhone && (
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl text-xs font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => setScope('my')}
                  className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                    scope === 'my'
                      ? 'bg-white text-fuchsia-700 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  My Results ({userScratchBills.length})
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                    scope === 'all'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  All Winners ({bills.length})
                </button>
              </div>
            )}
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('scratch')}
              className={`px-3.5 py-1.5 rounded-xl font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'scratch'
                  ? 'bg-gradient-to-r from-fuchsia-600 to-rose-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              <span>🎁 Scratch Card Results ({filteredScratchBills.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('points')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'points'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Claimed SS Coins ({filteredEarnedBills.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Records ({filteredScratchBills.length + filteredEarnedBills.length})
            </button>
          </div>
        </div>

        {/* Modal Body: List of Past Scratch Results */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1 text-left bg-slate-50/50">
          {activeTab === 'scratch' && filteredScratchBills.length === 0 ? (
            <div className="text-center py-12 px-4 bg-white rounded-3xl border border-dashed border-slate-200">
              <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-3 shadow-inner">
                <Gift className="w-8 h-8" />
              </div>
              <h4 className="font-black text-slate-800 text-base">
                No past scratch card results found
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                {scope === 'my' && customerPhone
                  ? `You haven't scratched any cards with +91 ${customerPhone} yet. Enter your supermarket bill to scratch and win exciting prizes!`
                  : 'No scratch cards have been redeemed yet. Enter a bill number on the main screen to scratch and win!'}
              </p>
              {onStartScratch && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartScratch();
                  }}
                  className="mt-4 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-rose-600 text-white font-black text-xs shadow-md shadow-rose-200 hover:from-fuchsia-700 hover:to-rose-700 transition-all cursor-pointer"
                >
                  🎁 Scratch a Bill Now (பரிசு வெல்ல)
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Scratch & Win Results Section */}
              {(activeTab === 'scratch' || activeTab === 'all') &&
                filteredScratchBills.map((bill) => {
                  const { fullDate, time, relative } = formatWonDate(bill.redeemedAt);
                  const isCurrentUsers =
                    customerPhone && (bill.customerPhone || '').replace(/[^0-9]/g, '') === customerPhone;

                  return (
                    <div
                      key={`scratch-${bill.billNumber}`}
                      className="p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-fuchsia-300 hover:shadow-md transition-all space-y-3 group"
                    >
                      {/* Top Info Bar: Bill Number, Verification, and Relative Date */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-pink-50 text-pink-700 flex items-center justify-center font-bold text-xs shrink-0">
                            <Receipt className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="font-mono font-black text-sm text-slate-900">
                              Bill #{bill.billNumber}
                            </span>
                            <span className="text-xs font-bold text-fuchsia-700 ml-1.5">
                              (₹{bill.billAmount})
                            </span>
                          </div>
                          {isCurrentUsers && (
                            <span className="px-1.5 py-0.2 rounded-md bg-fuchsia-100 text-fuchsia-800 text-[10px] font-bold">
                              My Scratch
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Verified Winner</span>
                          </span>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {relative}
                          </span>
                        </div>
                      </div>

                      {/* PRIZE WON DISPLAY (Main Feature Focus) */}
                      <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-fuchsia-500/10 border border-amber-300/60 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-200">
                            <Gift className="w-6 h-6 text-white" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-black uppercase tracking-wide px-1.5 py-0.2 rounded bg-rose-500 text-white">
                                Prize Won
                              </span>
                              {bill.prize.tag && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-200/80 text-amber-900">
                                  {bill.prize.tag}
                                </span>
                              )}
                              {bill.prize.category && (
                                <span className="text-[10px] font-medium text-slate-500">
                                  • {bill.prize.category}
                                </span>
                              )}
                            </div>
                            <h4 className="text-sm sm:text-base font-black text-slate-900 mt-0.5 leading-snug truncate">
                              {bill.prize.name}
                            </h4>
                            {bill.prize.description && (
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                {bill.prize.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Points badge if this prize granted wallet points */}
                        {bill.prize.pointsReward && (
                          <div className="text-right shrink-0">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-400 text-slate-950 font-black text-xs shadow-xs font-mono">
                              <Coins className="w-3.5 h-3.5" />
                              <span>+{bill.prize.pointsReward} SS Coins</span>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* DATE WON & TIME METADATA */}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs text-slate-500 flex-wrap gap-2">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1 text-slate-700 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-fuchsia-600" />
                            <span><strong>Date:</strong> {fullDate}</span>
                          </div>
                          <div className="flex items-center gap-1 text-slate-500">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{time}</span>
                          </div>
                        </div>

                        {/* Interactive Actions */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedBillForVoucher(bill)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-700 font-bold text-[11px] transition-colors cursor-pointer border border-fuchsia-200"
                            title="View Official Digital Voucher"
                          >
                            <span>View Voucher</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendToWhatsApp(bill)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] transition-colors cursor-pointer border border-emerald-200"
                            title="Share/Claim on Store WhatsApp (7299399199)"
                          >
                            <MessageCircle className="w-3 h-3 text-emerald-600" />
                            <span className="hidden sm:inline">WhatsApp</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyToken(`SS-${bill.billNumber}`)}
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Copy Voucher Token"
                          >
                            {copiedToken === `SS-${bill.billNumber}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

              {/* Converted Points Bills Section */}
              {(activeTab === 'points' || activeTab === 'all') &&
                filteredEarnedBills.map((eb) => {
                  const { fullDate, time, relative } = formatWonDate(eb.submittedAt);
                  return (
                    <div
                      key={`earned-${eb.billNumber}`}
                      className="p-4 rounded-2xl bg-white border border-amber-200/90 hover:border-amber-300 hover:shadow-md transition-all space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Receipt className="w-4 h-4 text-amber-600 shrink-0" />
                          <span className="font-mono font-black text-sm text-slate-900">
                            Bill #{eb.billNumber}
                          </span>
                          <span className="text-xs font-bold text-amber-800">
                            (₹{eb.billAmount})
                          </span>
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Coins className="w-3 h-3 text-amber-700" />
                          <span>+{eb.pointsEarned} SS Coins Added</span>
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">
                          Bill to Claim SS Coin ({eb.paymentMethod.toUpperCase()})
                        </span>
                        <span className="font-mono font-black text-amber-800">
                          ₹{((eb.pointsEarned / 1000) * 100).toFixed(2)} Cash Equivalent
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1 text-slate-700 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-amber-600" />
                            <span>{fullDate}</span>
                          </div>
                          <div className="flex items-center gap-1 text-slate-500">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{time}</span>
                          </div>
                        </div>
                        <span className="text-[11px] text-slate-400">{relative}</span>
                      </div>
                    </div>
                  );
                })}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3.5 sm:p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          {bills.length > 0 ? (
            <button
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-700 font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Records (Testing)</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-400">Offline Cache Enabled</span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* DIGITAL PRIZE VOUCHER DETAIL POPUP */}
      {selectedBillForVoucher && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border-4 border-amber-400 overflow-hidden transform animate-scaleUp">
            {/* Voucher Header */}
            <div className="bg-gradient-to-r from-amber-500 via-rose-600 to-fuchsia-700 p-5 text-white text-center relative overflow-hidden">
              <button
                type="button"
                onClick={() => setSelectedBillForVoucher(null)}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-black/20 hover:bg-black/40 text-white cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-black/25 text-amber-200 text-[10px] font-bold mb-2">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>OFFICIAL PRIZE VOUCHER</span>
              </div>
              <h4 className="text-xl font-black tracking-wide">
                SS SUPER MARKET
              </h4>
              <p className="text-xs text-amber-100 font-medium">
                Manachanallur • Scratch &amp; Win Gift Reward
              </p>
            </div>

            {/* Voucher Content */}
            <div className="p-6 space-y-4 text-center">
              {/* Prize Highlight */}
              <div className="p-4 rounded-2xl bg-amber-50 border-2 border-dashed border-amber-300 space-y-2">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 to-rose-500 text-white flex items-center justify-center mx-auto shadow-md">
                  <Gift className="w-8 h-8 text-white" />
                </div>
                <h5 className="text-lg font-black text-slate-900 leading-tight">
                  {selectedBillForVoucher.prize.name}
                </h5>
                {selectedBillForVoucher.prize.tag && (
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase">
                    {selectedBillForVoucher.prize.tag}
                  </span>
                )}
                {selectedBillForVoucher.prize.pointsReward && (
                  <p className="text-xs font-bold text-amber-800">
                    🪙 +{selectedBillForVoucher.prize.pointsReward} SS Coins Credited
                  </p>
                )}
              </div>

              {/* Winning Date & Bill Reference */}
              <div className="bg-slate-50 rounded-2xl p-3.5 space-y-2 text-xs text-left">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Date Won:</span>
                  <span className="font-bold text-slate-800">
                    {formatWonDate(selectedBillForVoucher.redeemedAt).fullDate} at{' '}
                    {formatWonDate(selectedBillForVoucher.redeemedAt).time}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Bill Number:</span>
                  <span className="font-mono font-bold text-slate-800">
                    #{selectedBillForVoucher.billNumber}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Bill Amount:</span>
                  <span className="font-bold text-slate-800">
                    ₹{selectedBillForVoucher.billAmount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Official Token:</span>
                  <span className="font-mono font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded">
                    SS-{selectedBillForVoucher.billNumber}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSendToWhatsApp(selectedBillForVoucher)}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Claim Gift on WhatsApp (7299399199)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedBillForVoucher(null)}
                  className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  Back to Results
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
