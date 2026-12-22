import React, { useState, useEffect } from 'react';
import { CustomerAccount, CashVoucher, WalletTransaction } from '../types';
import {
  getCashVouchers,
  convertPointsToCashVoucher,
  useCashVoucher,
  getWalletTransactions,
  getCurrentCustomer,
  WALLET_REDEEM_GIFTS,
  redeemPointsForGift,
  getGiftClaims,
  GiftClaimRecord
} from '../utils/prizeEngine';
import {
  Wallet,
  Coins,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Copy,
  MessageCircle,
  Sparkles,
  Tag,
  Share2,
  Gift,
  HelpCircle,
  X,
  Store,
  Check,
  Ban,
  Receipt,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';

interface CustomerWalletModalProps {
  customer: CustomerAccount;
  isOpen: boolean;
  onClose: () => void;
  onPointsUpdated?: (updatedCustomer: CustomerAccount) => void;
  onUpdateCustomer?: (updatedCustomer: CustomerAccount) => void;
  onOpenBillToEarn?: () => void;
}

export const CustomerWalletModal: React.FC<CustomerWalletModalProps> = ({
  customer,
  isOpen,
  onClose,
  onPointsUpdated,
  onUpdateCustomer,
  onOpenBillToEarn
}) => {
  const notifyCustomerUpdate = (updated: CustomerAccount) => {
    onPointsUpdated?.(updated);
    onUpdateCustomer?.(updated);
  };
  const [activeTab, setActiveTab] = useState<'vouchers' | 'convert' | 'gifts' | 'earn' | 'history'>('vouchers');
  const [vouchers, setVouchers] = useState<CashVoucher[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [giftClaims, setGiftClaims] = useState<GiftClaimRecord[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Convert points form state
  const [convertPointsAmount, setConvertPointsAmount] = useState<number>(1000);
  const [convertError, setConvertError] = useState<string | null>(null);
  const [convertSuccess, setConvertSuccess] = useState<string | null>(null);

  // Quick action alerts
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const refreshData = () => {
    setVouchers(getCashVouchers(customer.whatsappNumber));
    setTransactions(getWalletTransactions(customer.whatsappNumber));
    setGiftClaims(getGiftClaims(customer.whatsappNumber));
  };

  useEffect(() => {
    if (isOpen) {
      refreshData();
      setConvertError(null);
      setConvertSuccess(null);
    }
  }, [isOpen, customer.points]);

  if (!isOpen) return null;

  const currentPoints = customer.points || 0;
  // Conversion formula: 1000 Points = ₹100 Cash
  const cashEquivalentValue = (currentPoints / 1000) * 100;
  const maxRedeemableSteps = Math.floor(currentPoints / 1000);
  const maxRedeemableCash = maxRedeemableSteps * 100;

  const handleClaimCashVoucher = (pointsToRedeem: number) => {
    setConvertError(null);
    setConvertSuccess(null);

    if (pointsToRedeem < 1000 || pointsToRedeem % 1000 !== 0) {
      setConvertError('SS Coins must be in multiples of 1,000 (1,000 SS Coins = ₹100 Cash)');
      return;
    }

    if (currentPoints < pointsToRedeem) {
      setConvertError(`You need at least ${pointsToRedeem} SS Coins. Your balance is ${currentPoints} SS Coins.`);
      return;
    }

    const res = convertPointsToCashVoucher(customer.whatsappNumber, pointsToRedeem);
    if (res.success && res.voucher) {
      const updated = getCurrentCustomer() || { ...customer, points: res.remainingPoints || 0 };
      notifyCustomerUpdate(updated);
      refreshData();
      setConvertSuccess(`Congratulations! ₹${res.voucher.cashAmount} Cash Voucher generated (${res.voucher.code}). SS Coins deducted from your wallet.`);
      setActiveTab('vouchers');
    } else {
      setConvertError(res.error || 'Failed to generate cash voucher. Please try again.');
    }
  };

  const handleRedeemGift = (giftId: string) => {
    setConvertError(null);
    setConvertSuccess(null);
    const res = redeemPointsForGift(customer.whatsappNumber, giftId);
    if (res.success && res.claim) {
      const updated = getCurrentCustomer() || { ...customer, points: res.remainingPoints || 0 };
      notifyCustomerUpdate(updated);
      refreshData();
      setActionNotice(`🎉 வாழ்த்துக்கள்! ${res.claim.giftName} வெற்றிகரமாக Redeem செய்யப்பட்டது! Claim Code: ${res.claim.claimCode}. உங்கள் கணக்கிலிருந்து ${res.claim.pointsDeducted} SS Coins கழிக்கப்பட்டன.`);
      setTimeout(() => setActionNotice(null), 8000);
    } else {
      alert(res.error || 'Failed to redeem gift.');
    }
  };

  const handleUseVoucher = (voucherCode: string) => {
    if (confirm(`Are you sure you want to mark Cash Voucher ${voucherCode} as USED? Once used, it cannot be reused (One-Time Use Only).`)) {
      const res = useCashVoucher(voucherCode);
      if (res.success) {
        refreshData();
        setActionNotice(`Cash voucher ${voucherCode} marked as USED. Enjoy your savings!`);
        setTimeout(() => setActionNotice(null), 4000);
      } else {
        alert(res.error || 'Failed to use voucher');
      }
    }
  };

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleWhatsAppShare = (v: CashVoucher) => {
    const text = encodeURIComponent(
      `🎆 *SS Super Market - Cash Discount Voucher* 🎆\n\n` +
      `Hello SS Super Market Team, I want to use my Cash Discount Voucher for my purchase:\n\n` +
      `💵 *Cash Discount Value:* ₹${v.cashAmount}.00\n` +
      `🎟️ *Voucher Code:* ${v.code}\n` +
      `📱 *Customer Mobile:* +91 ${customer.whatsappNumber}\n` +
      `✨ *SS Coins Redeemed:* ${v.pointsRedeemed} SS Coins (1,000 SS Coins = ₹100)\n` +
      `🔒 *Validity:* Strictly One-Time Use\n\n` +
      `Kindly apply this discount to my bill. Thank you!\n` +
      `Store: sssmart.in | Support: 72993 99199`
    );
    window.open(`https://wa.me/917299399199?text=${text}`, '_blank');
  };

  const handleWhatsAppStatusShare = (v: CashVoucher) => {
    const statusText =
      `🎆✨ *SS Super Market - Cash Discount Voucher* ✨🎆\n\n` +
      `🎉 நான் SS Super Market SS Coins மூலம் *₹${v.cashAmount}.00* Cash Discount வென்றுள்ளேன்! 💰\n\n` +
      `🎟️ *வவுச்சர் கோட்:* ${v.code}\n` +
      `⭐ *SS Coins:* ${v.pointsRedeemed} SS Coins (1,000 SS Coins = ₹100)\n` +
      `📱 *Customer:* +91 ${customer.whatsappNumber}\n\n` +
      `🏪 *SS Super Market* - சிறந்த தரம், குறைந்த விலை!\n` +
      `🌐 *ஆன்லைன் ஷாப்பிங்:* https://sssmart.in\n` +
      `📞 *வாட்ஸ்அப் ஆர்டர்:* 72993 99199\n\n` +
      `நீங்களும் சூப்பர் மார்க்கெட் பில் மூலம் SS Coins & ரொக்க தள்ளுபடி பெறுங்கள்! 🥳`;

    navigator.clipboard?.writeText(statusText);
    const encoded = encodeURIComponent(statusText);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
  };

  const activeVouchers = vouchers.filter((v) => v.status === 'active');
  const usedVouchers = vouchers.filter((v) => v.status === 'used');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl max-w-xl w-full text-left flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header Bar */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-500 via-orange-500 to-fuchsia-600 text-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/30 shadow-xs">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black tracking-tight">Customer Wallet</h2>
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase">
                  வாலெட்
                </span>
              </div>
              <p className="text-xs text-amber-100 font-medium">
                1,000 SS Coins = ₹100.00 Real Cash Voucher
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-white/80 hover:text-white rounded-full hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Wallet Notice */}
        {actionNotice && (
          <div className="p-3 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 px-6 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionNotice}</span>
          </div>
        )}

        {/* Balance Card */}
        <div className="p-5 sm:p-6 bg-slate-50 border-b border-slate-100">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {/* SS Coins Balance */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-bold mb-1">
                <span>SS Coins</span>
                <Coins className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
                {currentPoints.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {maxRedeemableSteps > 0
                  ? `Can claim ₹${maxRedeemableCash} in cash`
                  : 'Need 1,000 SS Coins for ₹100'}
              </p>
            </div>

            {/* Cash Equivalent */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100/60 border border-emerald-200 shadow-xs">
              <div className="flex items-center justify-between text-xs text-emerald-700 font-bold mb-1">
                <span>Cash Value</span>
                <span className="text-[10px] bg-emerald-200/60 text-emerald-800 px-1.5 py-0.5 rounded font-black">
                  1,000 SS Coins = ₹100
                </span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-emerald-800 font-mono">
                ₹{cashEquivalentValue.toFixed(2)}
              </p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                {activeVouchers.length} Active Cash Vouchers
              </p>
            </div>
          </div>

          {/* SS Coin Loading Policy (Strictly via Bills Only) */}
          <div className="mt-3 pt-3 border-t border-slate-200/60 flex items-center justify-between flex-wrap gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <Receipt className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="text-[11px] font-bold">
                பில் மூலமாக மட்டுமே SS Coin ஏற்றப்படும் (100 Rs = 1 SS Coin)
              </span>
            </div>
            {onOpenBillToEarn && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBillToEarn();
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Bill to Claim SS Coin</span>
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-slate-200 px-6 bg-white gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('vouchers')}
            className={`py-3 px-2 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'vouchers'
                ? 'border-fuchsia-600 text-fuchsia-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>My Cash Vouchers</span>
            <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-[10px] text-slate-600">
              {vouchers.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('convert')}
            className={`py-3 px-2 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'convert'
                ? 'border-fuchsia-600 text-fuchsia-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Claim Cash (க்ளைம்)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gifts')}
            className={`py-3 px-2 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'gifts'
                ? 'border-fuchsia-600 text-fuchsia-700 font-black'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Gift className="w-3.5 h-3.5 text-pink-500" />
            <span>Redeem Gifts</span>
            <span className="px-1.5 py-0.5 rounded-full bg-pink-100 text-pink-700 text-[10px] font-black">
              5 Boxes
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('earn')}
            className={`py-3 px-2 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'earn'
                ? 'border-fuchsia-600 text-fuchsia-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>Earn Money</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-3 px-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'border-fuchsia-600 text-fuchsia-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>History</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {/* TAB 1: MY CASH VOUCHERS */}
          {activeTab === 'vouchers' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">
                  Cash Discount Vouchers (பண வவுச்சர்கள்)
                </h3>
                <span className="text-[11px] text-slate-500">
                  Strictly One-Time Use
                </span>
              </div>

              {vouchers.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
                    <Tag className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">No Cash Vouchers Yet</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      You haven't converted SS Coins to cash vouchers yet. Click "Claim Cash" to convert 1,000 SS Coins into ₹100 Cash!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('convert')}
                    className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold text-xs rounded-xl shadow-xs hover:from-amber-600 transition-all cursor-pointer"
                  >
                    Convert SS Coins to Cash Voucher
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {vouchers.map((v) => {
                    const isUsed = v.status === 'used';
                    return (
                      <div
                        key={v.id}
                        className={`p-4 rounded-2xl border transition-all ${
                          isUsed
                            ? 'bg-slate-100/70 border-slate-200 opacity-60'
                            : 'bg-gradient-to-br from-amber-50/60 to-white border-amber-300 shadow-xs'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-base sm:text-lg font-black text-slate-900">
                                ₹{v.cashAmount}.00 Cash Discount
                              </span>
                              {isUsed ? (
                                <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-black uppercase flex items-center gap-1">
                                  <Ban className="w-3 h-3" />
                                  <span>USED (One-time used)</span>
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase flex items-center gap-1">
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span>ACTIVE (Ready to use)</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-3 text-xs text-slate-500 font-mono flex-wrap">
                              <span>Code: <strong className="text-slate-900">{v.code}</strong></span>
                              <span>•</span>
                              <span>{v.pointsRedeemed} SS Coins</span>
                              <span>•</span>
                              <span>{new Date(v.createdAt).toLocaleDateString()}</span>
                            </div>

                            {isUsed && v.usedAt && (
                              <p className="text-[11px] text-rose-600 font-semibold pt-0.5">
                                Redeemed on {new Date(v.usedAt).toLocaleString()}
                              </p>
                            )}
                          </div>

                          {/* Actions */}
                          {!isUsed && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleCopy(v.code)}
                                className="p-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                                title="Copy voucher code"
                              >
                                {copiedCode === v.code ? '✓ Copied' : <Copy className="w-3.5 h-3.5" />}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleWhatsAppStatusShare(v)}
                                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                                title="Post voucher to WhatsApp Status (வாட்ஸ்அப் ஸ்டேட்டஸில் வைக்க)"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                                <span>WhatsApp Status</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleWhatsAppShare(v)}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                                title="Send voucher to WhatsApp store line"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>WhatsApp 72993 99199</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleUseVoucher(v.code)}
                                className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                                title="Mark as used at counter"
                              >
                                Use Now
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CLAIM CASH VOUCHER (CONVERTER 1000 PTS = ₹100) */}
          {activeTab === 'convert' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <Coins className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 space-y-1">
                  <p className="font-bold">Official Conversion Rule:</p>
                  <p>
                    <strong>1,000 SS Coins = ₹100.00 Real Cash Discount</strong>
                  </p>
                  <p className="text-amber-800 text-[11px]">
                    When claimed, a dedicated one-time-use Cash Discount Voucher will be generated, and the corresponding SS Coins will be automatically deducted from your wallet.
                  </p>
                </div>
              </div>

              {convertError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{convertError}</span>
                </div>
              )}

              {convertSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{convertSuccess}</span>
                </div>
              )}

              {/* Conversion Presets */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Select Voucher Value to Claim (க்ளைம் செய்ய வேண்டிய தொகை):
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { pts: 1000, cash: 100 },
                    { pts: 2000, cash: 200 },
                    { pts: 3000, cash: 300 },
                    { pts: 5000, cash: 500 },
                    { pts: 10000, cash: 1000 },
                    { pts: 20000, cash: 2000 }
                  ].map((preset) => {
                    const canAfford = currentPoints >= preset.pts;
                    return (
                      <button
                        key={preset.pts}
                        type="button"
                        onClick={() => handleClaimCashVoucher(preset.pts)}
                        disabled={!canAfford}
                        className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between gap-1 ${
                          canAfford
                            ? 'bg-white hover:bg-amber-50/80 border-amber-300 shadow-xs hover:shadow-md'
                            : 'bg-slate-50 border-slate-200 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <span className="text-base sm:text-lg font-black text-emerald-700 font-mono">
                          ₹{preset.cash} Cash
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          {preset.pts.toLocaleString()} SS Coins
                        </span>
                        <span
                          className={`mt-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            canAfford
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {canAfford ? 'Claim' : 'Need SS Coins'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom SS Coins Converter */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Or Convert Custom Multiple of 1,000 SS Coins:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="1000"
                    min="1000"
                    max={currentPoints}
                    value={convertPointsAmount}
                    onChange={(e) => setConvertPointsAmount(parseInt(e.target.value) || 1000)}
                    className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold font-mono"
                  />
                  <div className="text-right px-2">
                    <span className="text-xs text-slate-400 block">Gets Cash</span>
                    <span className="text-sm font-black text-emerald-700 font-mono">
                      = ₹{((convertPointsAmount / 1000) * 100).toFixed(2)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleClaimCashVoucher(convertPointsAmount)}
                    disabled={currentPoints < convertPointsAmount}
                    className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
                  >
                    Claim Cash
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: REDEEM GIFTS (Point to Win 1-5 Gift Boxes) */}
          {activeTab === 'gifts' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-r from-pink-600 via-rose-600 to-amber-600 text-white space-y-1">
                <div className="flex items-center gap-2">
                  <Gift className="w-5 h-5 text-amber-200" />
                  <h4 className="text-sm font-black">
                    Redeem SS Coins for Mega Gifts (பரிசுகள் பெறுக)
                  </h4>
                </div>
                <p className="text-xs text-pink-100">
                  உங்கள் வாலெட் SS Coins-ஐ மாற்றி மெகா பரிசுகளைப் பெறுங்கள்! பரிசு பெற்றவுடன் SS Coins கழிக்கப்படும்.
                </p>
              </div>

              {/* Gifts Catalog */}
              <div className="space-y-3">
                {WALLET_REDEEM_GIFTS.map((gift) => {
                  const canRedeem = currentPoints >= gift.pointsRequired && gift.status === 'available';
                  const isComingSoon = gift.status === 'coming_soon';

                  return (
                    <div
                      key={gift.id}
                      className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-pink-300 transition-all shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <img
                          src={gift.imageUrl}
                          alt={gift.name}
                          className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full bg-pink-100 text-pink-800 text-[10px] font-black uppercase">
                              Box {gift.boxNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black font-mono">
                              {gift.pointsRequired.toLocaleString()} SS Coins
                            </span>
                            {isComingSoon && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                                Coming Soon
                              </span>
                            )}
                          </div>
                          <h5 className="text-sm font-black text-slate-900 leading-tight">
                            {gift.name}
                          </h5>
                          <p className="text-xs text-slate-600 font-semibold">
                            {gift.tamilName}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Market Value: ₹{gift.marketValue.toLocaleString()} • {gift.description}
                          </p>
                        </div>
                      </div>

                      <div className="w-full sm:w-auto shrink-0 flex flex-col items-end gap-1.5">
                        {isComingSoon ? (
                          <span className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-100 text-slate-500 font-black text-xs text-center border border-slate-200">
                            Coming Soon
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRedeemGift(gift.id)}
                            disabled={!canRedeem}
                            className={`w-full sm:w-auto px-5 py-2.5 rounded-xl font-black text-xs transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer ${
                              canRedeem
                                ? 'bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white active:scale-95'
                                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                            }`}
                          >
                            <Gift className="w-3.5 h-3.5" />
                            <span>{canRedeem ? 'Redeem Gift Now' : `Need ${gift.pointsRequired - currentPoints} more SS Coins`}</span>
                          </button>
                        )}
                        <span className="text-[10px] text-slate-400">
                          {canRedeem ? '✓ Instantly deducts SS Coins' : `Balance: ${currentPoints} SS Coins`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Claimed Gifts History */}
              {giftClaims.length > 0 && (
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <h5 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Claimed Gifts (நீங்கள் வென்ற பரிசுகள்):
                  </h5>
                  <div className="space-y-2">
                    {giftClaims.map((claim) => (
                      <div
                        key={claim.id}
                        className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold text-emerald-950">
                            {claim.giftName} ({claim.claimCode})
                          </p>
                          <p className="text-[10px] text-emerald-700">
                            Claimed on {new Date(claim.claimedAt).toLocaleDateString()} • -{claim.pointsDeducted} SS Coins Deducted
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 font-black text-[10px]">
                          Store Pickup Ready ✓
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: EARN SS COINS */}
          {activeTab === 'earn' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-fuchsia-600 text-white space-y-1">
                <h4 className="text-sm font-black">Earn SS Coins &amp; Cash Rewards</h4>
                <p className="text-xs text-amber-100">
                  Participate in store programs, refer friends, and scan receipts to build SS Coins faster!
                </p>
              </div>

              <div className="space-y-2.5">
                {/* Earn Method 0: Bill to Claim SS Coin Hub */}
                <div className="p-4 rounded-2xl bg-blue-50 border-2 border-blue-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shrink-0 shadow-xs">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-black text-slate-900">
                          Bill to Claim SS Coin Hub
                        </p>
                        <span className="px-2 py-0.5 rounded-md bg-blue-200 text-blue-900 text-[10px] font-black uppercase">
                          100 Rs = 1 SS Coin
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Submit store bills (67800+) to earn SS Coins &amp; convert 1,000 SS Coins = ₹100 Cash!
                      </p>
                    </div>
                  </div>
                  {onOpenBillToEarn && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenBillToEarn();
                      }}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors cursor-pointer shrink-0 shadow-xs flex items-center gap-1.5"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>Open Claim Hub</span>
                    </button>
                  )}
                </div>

                {/* Earn Method 1: Refer a Friend */}
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold shrink-0">
                      <Share2 className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Refer a Friend</p>
                      <p className="text-[11px] text-slate-500">Invite friends to submit store bills &amp; earn SS Coin cash discounts</p>
                    </div>
                  </div>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent('Shop at SS Super Market and convert your bills into SS Coins & cash vouchers! 100 Rs = 1 SS Coin & 1,000 SS Coins = ₹100 Cash. Check your wallet: https://sssmart.in')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors cursor-pointer shrink-0 flex items-center gap-1"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>Share Link</span>
                  </a>
                </div>

                {/* Earn Method 2 */}
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Shop In-Store or Online</p>
                      <p className="text-[11px] text-slate-500">Get SS Coins for every ₹100 grocery shopping</p>
                    </div>
                  </div>
                  <a
                    href="https://sssmart.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs transition-colors cursor-pointer shrink-0"
                  >
                    Shop Now
                  </a>
                </div>

                {/* Earn Method 3 */}
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                      <Gift className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Festival Scratch &amp; Win</p>
                      <p className="text-[11px] text-slate-500">Every bill 67800+ wins guaranteed gifts and bonus SS Coins</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold text-xs transition-colors cursor-pointer shrink-0"
                  >
                    Scratch Card
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: WALLET TRANSACTIONS HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Recent SS Coin Activities
              </h4>

              {transactions.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No SS Coin transactions recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {transactions.map((t) => (
                    <div key={t.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-800">{t.description}</p>
                        <p className="text-[10px] text-slate-400">
                          {new Date(t.date).toLocaleString()}
                        </p>
                      </div>
                      <div
                        className={`font-mono font-bold text-right ${
                          t.type === 'earn' ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {t.type === 'earn' ? `+${t.points} SS Coins` : `${t.points} SS Coins`}
                        {t.cashEquivalent && (
                          <span className="block text-[10px] text-slate-400">
                            (₹{t.cashEquivalent.toFixed(2)})
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>SS Super Market SS Coin Wallet</span>
          <span className="font-bold text-slate-700">1,000 SS Coins = ₹100 Cash</span>
        </div>
      </div>
    </div>
  );
};
