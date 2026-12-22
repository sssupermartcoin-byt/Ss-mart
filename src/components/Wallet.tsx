import React, { useState, useEffect, useMemo } from 'react';
import { CustomerAccount, WalletTransaction, CashVoucher } from '../types';
import {
  getCurrentCustomer,
  getWalletTransactions,
  getCashVouchers,
  convertPointsToCashVoucher,
  saveCustomerAccount,
  setCurrentCustomer
} from '../utils/prizeEngine';
import {
  Wallet as WalletIcon,
  Sparkles,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Coins,
  Ticket,
  Search,
  Filter,
  Receipt,
  Copy,
  Check,
  ChevronRight,
  HelpCircle,
  ShieldCheck,
  Share2
} from 'lucide-react';
import { WalletOfferSlideshowPanel } from './WalletOfferSlideshowPanel';

export interface WalletProps {
  /**
   * The customer whose wallet is being displayed.
   * If omitted, the component falls back to getCurrentCustomer().
   */
  customer?: CustomerAccount | null;
  /**
   * Callback invoked when points are updated (e.g. after a conversion/claim).
   */
  onPointsUpdated?: (updatedCustomer: CustomerAccount) => void;
  /**
   * Optional callback to close if used within a modal or drawer.
   */
  onClose?: () => void;
  /**
   * Optional callback to redirect the user to the "Bill to Earn" section.
   */
  onNavigateToEarn?: () => void;
  /**
   * Optional callback to open Admin Panel to edit offer panel
   */
  onOpenAdmin?: () => void;
  /**
   * Custom CSS classes for the container.
   */
  className?: string;
  /**
   * Whether to display as an embedded widget (compact) or full dashboard card.
   */
  variant?: 'card' | 'standalone' | 'compact';
}

export const Wallet: React.FC<WalletProps> = ({
  customer: propCustomer,
  onPointsUpdated,
  onClose,
  onNavigateToEarn,
  onOpenAdmin,
  className = '',
  variant = 'standalone'
}) => {
  // Sync customer from props or local storage
  const [internalCustomer, setInternalCustomer] = useState<CustomerAccount | null>(
    () => propCustomer || getCurrentCustomer()
  );

  useEffect(() => {
    if (propCustomer) {
      setInternalCustomer(propCustomer);
    } else {
      setInternalCustomer(getCurrentCustomer());
    }
  }, [propCustomer]);

  const activeCustomer = propCustomer || internalCustomer;
  const currentPoints = activeCustomer?.points || 0;
  const phone = activeCustomer?.whatsappNumber || '';

  // Local state for transactions & vouchers
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [cashVouchers, setCashVouchers] = useState<CashVoucher[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'earn' | 'redeem'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Claim State
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimSuccessMsg, setClaimSuccessMsg] = useState<string | null>(null);
  const [claimErrorMsg, setClaimErrorMsg] = useState<string | null>(null);
  const [latestVoucher, setLatestVoucher] = useState<CashVoucher | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Claim amount step (default is 1000 points = 100 Rs)
  const [selectedPointsToClaim, setSelectedPointsToClaim] = useState<number>(1000);

  // Load wallet transactions & vouchers
  const refreshTransactions = () => {
    if (phone) {
      setTransactions(getWalletTransactions(phone));
      setCashVouchers(getCashVouchers(phone));
    }
  };

  useEffect(() => {
    refreshTransactions();
  }, [phone, currentPoints]);

  // Calculations:
  // Rule: 1,000 Points = ₹100 Cash
  const cashEquivalent = (currentPoints / 1000) * 100;
  const redeemableSteps = Math.floor(currentPoints / 1000);
  const maxClaimableCash = redeemableSteps * 100;
  const pointsToNextMilestone = currentPoints % 1000 === 0 && currentPoints > 0 ? 0 : 1000 - (currentPoints % 1000);
  const progressPercent = Math.min(100, Math.round(((currentPoints % 1000) / 1000) * 100));

  // Handler for Claim Button: Converts 1000 points to 100 Rs
  const handleClaim = (pointsAmount: number = 1000) => {
    if (!phone) {
      setClaimErrorMsg('Please sign in to your customer account to claim SS Coins.');
      return;
    }

    if (currentPoints < pointsAmount) {
      setClaimErrorMsg(
        `Insufficient SS Coins. You need at least ${pointsAmount.toLocaleString()} SS Coins to claim ₹${(
          (pointsAmount / 1000) *
          100
        ).toFixed(0)} cash. Your current balance is ${currentPoints.toLocaleString()} SS Coins.`
      );
      return;
    }

    setIsClaiming(true);
    setClaimErrorMsg(null);
    setClaimSuccessMsg(null);

    try {
      const res = convertPointsToCashVoucher(phone, pointsAmount);

      if (res.success && res.voucher) {
        const cashValue = res.voucher.cashAmount;
        setLatestVoucher(res.voucher);
        setClaimSuccessMsg(
          `Success! ₹${cashValue} Cash Voucher generated (${res.voucher.code}). Deducted ${pointsAmount.toLocaleString()} SS Coins.`
        );

        // Update active customer state
        if (activeCustomer) {
          const updated: CustomerAccount = {
            ...activeCustomer,
            points: res.remainingPoints !== undefined ? res.remainingPoints : currentPoints - pointsAmount
          };
          setInternalCustomer(updated);
          onPointsUpdated?.(updated);
        }

        refreshTransactions();
      } else {
        setClaimErrorMsg(res.error || 'Failed to claim cash voucher. Please try again.');
      }
    } catch {
      setClaimErrorMsg('An unexpected error occurred while claiming SS Coins.');
    } finally {
      setIsClaiming(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleWhatsAppStatus = (voucher: CashVoucher) => {
    const statusText =
      `🎆✨ *SS Super Market - Cash Discount Voucher* ✨🎆\n\n` +
      `🎉 நான் SS Super Market SS Coins மூலம் *₹${voucher.cashAmount}.00* Cash Discount வென்றுள்ளேன்! 💰\n\n` +
      `🎟️ *வவுச்சர் கோட்:* ${voucher.code}\n` +
      `⭐ *SS Coins:* ${voucher.pointsRedeemed} SS Coins (1,000 SS Coins = ₹100)\n` +
      `📱 *Customer Mobile:* +91 ${phone}\n\n` +
      `🏪 *SS Super Market* - சிறந்த தரம், குறைந்த விலை!\n` +
      `🌐 *ஆன்லைன் ஷாப்பிங்:* https://sssmart.in\n` +
      `📞 *வாட்ஸ்அப் ஆர்டர்:* 72993 99199\n\n` +
      `நீங்களும் சூப்பர் மார்க்கெட் பில் மூலம் SS Coins & ரொக்க தள்ளுபடி பெறுங்கள்! 🥳`;

    navigator.clipboard?.writeText(statusText);
    const encoded = encodeURIComponent(statusText);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
  };

  // Filtered transactions for the log
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const matchesFilter = filterType === 'all' || t.type === filterType;
      const matchesSearch =
        !searchQuery.trim() ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.points.toString().includes(searchQuery);
      return matchesFilter && matchesSearch;
    });
  }, [transactions, filterType, searchQuery]);

  return (
    <div
      id="customer-wallet-component"
      className={`bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col ${className}`}
    >
      {/* WALLET HEADER */}
      <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-amber-950 text-white flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center font-black shadow-lg shadow-amber-500/30 shrink-0">
            <WalletIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                SS Coin Wallet
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 text-[10px] font-black uppercase">
                100 Rs = 1 SS Coin
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[10px] font-black uppercase">
                1,000 SS Coins = ₹100
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              {phone ? `Account: +91 ${phone}` : 'SS Coin & Cash Conversion Ledger'}
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        )}
      </div>

      {/* SECTION 1: BALANCE DISPLAY & CLAIM CONVERTER */}
      <div className="p-5 sm:p-6 bg-gradient-to-b from-amber-50/60 to-white border-b border-slate-200 space-y-5">
        <WalletOfferSlideshowPanel
          onStartScratchAndWin={onNavigateToEarn}
          onOpenOnlineShopping={() => {
            window.location.hash = '#shopping';
          }}
          onOpenBillToPoints={onNavigateToEarn}
          onOpenAdmin={onOpenAdmin}
        />

        {/* Balance Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Current SS Coin Balance */}
          <div className="p-4 rounded-2xl bg-white border-2 border-amber-200 shadow-xs flex flex-col justify-between">
            <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              <span>SS Coin Balance</span>
            </span>
            <div className="my-2">
              <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono tracking-tight">
                {currentPoints.toLocaleString()} <span className="text-sm font-bold text-amber-600">SS Coins</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-500 flex items-center justify-between">
              <span>Next ₹100 in:</span>
              <strong className="font-mono text-slate-800">
                {pointsToNextMilestone === 0 ? 'Ready to Claim!' : `${pointsToNextMilestone} SS Coins`}
              </strong>
            </div>
          </div>

          {/* Cash Equivalent */}
          <div className="p-4 rounded-2xl bg-white border-2 border-emerald-200 shadow-xs flex flex-col justify-between">
            <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Ticket className="w-3.5 h-3.5 text-emerald-600" />
              <span>Total Cash Equivalent</span>
            </span>
            <div className="my-2">
              <div className="text-2xl sm:text-3xl font-black text-emerald-700 font-mono tracking-tight">
                ₹{cashEquivalent.toFixed(2)}
              </div>
            </div>
            <div className="text-[11px] text-slate-500 flex items-center justify-between">
              <span>Formula:</span>
              <span className="font-mono font-bold text-emerald-800">1,000 SS Coins = ₹100</span>
            </div>
          </div>

          {/* Claimable Now */}
          <div className="p-4 rounded-2xl bg-white border-2 border-blue-200 shadow-xs flex flex-col justify-between">
            <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Available to Claim Now</span>
            </span>
            <div className="my-2">
              <div className="text-2xl sm:text-3xl font-black text-blue-700 font-mono tracking-tight">
                ₹{maxClaimableCash.toFixed(0)} <span className="text-xs font-bold text-slate-500">({redeemableSteps} Vouchers)</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-500 flex items-center justify-between">
              <span>Ready Steps:</span>
              <strong className="font-mono text-blue-900">{redeemableSteps} x ₹100</strong>
            </div>
          </div>
        </div>

        {/* Milestone Progress Bar */}
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              <span>Conversion Progress to Next ₹100 Voucher</span>
            </span>
            <span className="font-mono font-black text-amber-700">
              {currentPoints % 1000} / 1,000 SS Coins ({progressPercent}%)
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* THE CLAIM CONVERTER ACTION BOX */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-amber-300 shadow-xs space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <span>Convert SS Coins to Cash Voucher</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                  1,000 SS Coins = ₹100
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click below to deduct 1,000 SS Coins and get an instant ₹100 Cash Voucher to spend at checkout!
              </p>
            </div>

            {redeemableSteps > 1 && (
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 shrink-0">
                <span>Claim Amount:</span>
                <select
                  value={selectedPointsToClaim}
                  onChange={(e) => setSelectedPointsToClaim(Number(e.target.value))}
                  className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-xs focus:outline-none focus:border-amber-500"
                >
                  {Array.from({ length: Math.min(redeemableSteps, 5) }).map((_, i) => {
                    const pts = (i + 1) * 1000;
                    const cash = (i + 1) * 100;
                    return (
                      <option key={pts} value={pts}>
                        {pts.toLocaleString()} SS Coins = ₹{cash} Cash
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
          </div>

          {/* Messages */}
          {claimErrorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{claimErrorMsg}</span>
            </div>
          )}

          {claimSuccessMsg && latestVoucher && (
            <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 text-xs space-y-2 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-black text-sm text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Cash Voucher Claimed Successfully!</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 text-[10px] font-black uppercase">
                  Active • 1-Time Use
                </span>
              </div>
              <p className="text-slate-600">
                Present this code at the SS Super Market billing counter to receive your ₹{latestVoucher.cashAmount} cash discount:
              </p>
              <div className="p-2.5 rounded-xl bg-white border border-emerald-200 flex items-center justify-between gap-2 flex-wrap">
                <span className="font-mono font-black text-base text-slate-900 tracking-wider">
                  {latestVoucher.code}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(latestVoucher.code)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {copiedCode === latestVoucher.code ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleWhatsAppStatus(latestVoucher)}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                    title="Put on WhatsApp Status (வாட்ஸ்அப் ஸ்டேட்டஸில் வைக்க)"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp Status</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* THE CLAIM BUTTON */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
            <button
              id="wallet-claim-btn"
              type="button"
              disabled={isClaiming || currentPoints < selectedPointsToClaim}
              onClick={() => handleClaim(selectedPointsToClaim)}
              className={`w-full sm:w-auto flex-1 py-3 px-6 rounded-xl font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                currentPoints >= selectedPointsToClaim
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-emerald-200 hover:shadow-lg active:scale-98'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>
                {isClaiming
                  ? 'Converting SS Coins...'
                  : currentPoints >= selectedPointsToClaim
                  ? `Claim ₹${((selectedPointsToClaim / 1000) * 100).toFixed(0)} Cash (${selectedPointsToClaim.toLocaleString()} SS Coins)`
                  : `Claim ₹100 Cash (Requires 1,000 SS Coins)`}
              </span>
            </button>

            {onNavigateToEarn && (
              <button
                type="button"
                onClick={onNavigateToEarn}
                className="w-full sm:w-auto px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Receipt className="w-4 h-4 text-blue-600" />
                <span>Claim More SS Coins (100 Rs = 1 SS Coin)</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 2: TRANSACTION HISTORY LOG */}
      <div className="p-5 sm:p-6 space-y-4 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-600" />
              <span>SS Coin History Log (பரிவர்த்தனை வரலாறு)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Full record of earned SS Coins, bills, transfers, and cash claims
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                filterType === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              All ({transactions.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('earn')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                filterType === 'earn'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ArrowUpRight className="w-3 h-3 text-emerald-600" />
              <span>Earned</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterType('redeem')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                filterType === 'redeem'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ArrowDownRight className="w-3 h-3 text-amber-600" />
              <span>Claimed</span>
            </button>
          </div>
        </div>

        {transactions.length > 4 && (
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by bill number, task, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-amber-500"
            />
          </div>
        )}

        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <Receipt className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">
              No SS Coin transactions found
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {filterType !== 'all'
                ? `No ${filterType} transactions recorded yet.`
                : 'Submit store bills (100 Rs = 1 SS Coin) to earn SS Coins!'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs max-h-80 overflow-y-auto">
            {filteredTransactions.map((txn) => {
              const isEarn = txn.type === 'earn';
              const formattedDate = new Date(txn.date).toLocaleString([], {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              });

              return (
                <div
                  key={txn.id}
                  className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-black shrink-0 ${
                        isEarn
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {isEarn ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 leading-snug">
                        {txn.description}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 font-mono">
                        <span>{formattedDate}</span>
                        {txn.cashEquivalent && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-700 font-semibold">
                              Value: ₹{txn.cashEquivalent.toFixed(2)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`font-mono font-black text-xs sm:text-sm px-2.5 py-1 rounded-lg ${
                        isEarn
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {isEarn ? `+${txn.points}` : `${txn.points}`} SS Coins
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* FOOTER RULES SUMMARY */}
      <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
        <span className="font-medium">SS Super Market SS Coin Ledger</span>
        <span className="font-mono font-bold text-slate-700">100 Rs = 1 SS Coin • 1,000 SS Coins = ₹100 Cash</span>
      </div>
    </div>
  );
};
