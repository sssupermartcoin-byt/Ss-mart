import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CustomerAccount,
  RedeemedBill,
  CashVoucher,
  CoinTransferRecord
} from '../types';
import { getEarnedBills, getCoinTransfers } from '../utils/prizeEngine';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  Ticket,
  Coins,
  Gift,
  CheckCircle2,
  Ban,
  Check,
  Share2,
  MessageCircle,
  Copy,
  Sparkles,
  X,
  ArrowRight,
  Clock,
  History,
  Receipt,
  WifiOff,
  Wallet,
  Send,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-react';

interface CustomerHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerAccount;
  customerBills: RedeemedBill[];
  cashVouchers: CashVoucher[];
  onClaimCash: (points: number) => void;
  onUseVoucher: (code: string) => void;
  onOpenStatusModal: (bill: RedeemedBill) => void;
  onOpenCashVoucherStatus: (voucher: CashVoucher) => void;
  copiedVoucher: string | null;
  onCopyVoucher: (code: string) => void;
  onSendToWhatsApp: (bill: RedeemedBill) => void;
  onSendCashVoucherWhatsApp: (voucher: CashVoucher) => void;
  onStartScratchAndWin: () => void;
}

export const CustomerHistoryModal: React.FC<CustomerHistoryModalProps> = ({
  isOpen,
  onClose,
  customer,
  customerBills,
  cashVouchers,
  onClaimCash,
  onUseVoucher,
  onOpenStatusModal,
  onOpenCashVoucherStatus,
  copiedVoucher,
  onCopyVoucher,
  onSendToWhatsApp,
  onSendCashVoucherWhatsApp,
  onStartScratchAndWin
}) => {
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<'scratch' | 'points_bills' | 'cash' | 'transfers'>('scratch');
  const [coinTransfers, setCoinTransfers] = useState<CoinTransferRecord[]>([]);
  const [copiedTransferId, setCopiedTransferId] = useState<string | null>(null);

  const cleanCustomerPhone = (customer?.whatsappNumber || '').replace(/[^0-9]/g, '').slice(-10);

  const earnedBills = useMemo(() => {
    const all = getEarnedBills();
    return all.filter((eb) => eb.customerPhone.replace(/[^0-9]/g, '').slice(-10) === cleanCustomerPhone);
  }, [cleanCustomerPhone, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const loadTransfers = () => {
      setCoinTransfers(getCoinTransfers(customer?.whatsappNumber));
    };
    loadTransfers();
    window.addEventListener('ss_coin_transfers_updated', loadTransfers);
    window.addEventListener('ss_wallet_updated', loadTransfers);
    window.addEventListener('storage', loadTransfers);
    return () => {
      window.removeEventListener('ss_coin_transfers_updated', loadTransfers);
      window.removeEventListener('ss_wallet_updated', loadTransfers);
      window.removeEventListener('storage', loadTransfers);
    };
  }, [isOpen, customer?.whatsappNumber]);

  const currentPoints = customer?.points || 0;
  const cashEquivalent = ((currentPoints / 1000) * 100).toFixed(2);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeIn">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: 'spring', stiffness: 350, damping: 28 }}
          className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden text-left relative"
        >
          {/* Top Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-gradient-to-r from-slate-50 via-white to-pink-50/40 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#E6007E] to-rose-600 text-white flex items-center justify-center shadow-md shadow-pink-500/20 shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight flex items-center gap-2">
                  <span>Customer Rewards &amp; History</span>
                  <span className="text-[10px] font-bold text-[#E6007E] bg-pink-100 px-2 py-0.5 rounded-full">
                    வரலாறு
                  </span>
                  {!isOnline && (
                    <span className="text-[10px] font-black text-amber-900 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300 flex items-center gap-1">
                      <WifiOff className="w-3 h-3" />
                      <span>Offline Cached</span>
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {customer.name || 'Member'} • +91 {customer.whatsappNumber}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              title="Close History"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Current SS Coin Balance Bar */}
          <div className="mx-4 sm:mx-5 mt-3 p-3 rounded-2xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/20 border border-amber-300/80 flex items-center justify-between gap-3 text-left">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-400/25 border border-amber-400/40 text-amber-700 flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-amber-900 tracking-wider block">
                  Current SS Coin Balance (தற்போதைய SS Coin இருப்பு)
                </span>
                <div className="flex items-baseline gap-1.5 leading-tight">
                  <span className="text-sm sm:text-base font-black text-slate-900 font-mono">
                    {currentPoints.toLocaleString()} SS Coins
                  </span>
                  <span className="text-xs font-bold text-amber-800 font-mono">
                    (₹{cashEquivalent} Cash Value)
                  </span>
                </div>
              </div>
            </div>

            <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-lg border border-amber-200">
              1,000 SS Coins = ₹100
            </span>
          </div>

          {/* Navigation Tabs */}
          <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap shrink-0 bg-white">
            <div className="flex p-1 bg-slate-100 rounded-2xl border border-slate-200 gap-1 overflow-x-auto">
              <button
                type="button"
                id="modal-tab-scratch-gifts"
                onClick={() => setActiveTab('scratch')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  activeTab === 'scratch'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Ticket className="w-3.5 h-3.5 text-fuchsia-600" />
                <span>Scratch Gifts ({customerBills.length})</span>
              </button>

              <button
                type="button"
                id="modal-tab-points-bills"
                onClick={() => setActiveTab('points_bills')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  activeTab === 'points_bills'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Receipt className="w-3.5 h-3.5 text-amber-600" />
                <span>SS Coin Bills ({earnedBills.length})</span>
              </button>

              <button
                type="button"
                id="modal-tab-cash-vouchers"
                onClick={() => setActiveTab('cash')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  activeTab === 'cash'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Coins className="w-3.5 h-3.5 text-amber-600" />
                <span>Cash Vouchers ({cashVouchers.length})</span>
              </button>

              <button
                type="button"
                id="modal-tab-coin-transfers"
                onClick={() => setActiveTab('transfers')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  activeTab === 'transfers'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Send className="w-3.5 h-3.5 text-[#E6007E]" />
                <span>Coin Transfers ({coinTransfers.length})</span>
              </button>
            </div>

            <div className="text-[11px] text-slate-500">
              WhatsApp Claim: <strong className="text-slate-800 font-mono">72993 99199</strong>
            </div>
          </div>

          {/* Scrollable Content Body */}
          <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1">
            {/* TAB 1: SCRATCH GIFTS */}
            {activeTab === 'scratch' && (
              <div>
                {customerBills.length === 0 ? (
                  <div className="text-center py-10 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 space-y-3">
                    <div className="w-12 h-12 rounded-full bg-fuchsia-100 text-fuchsia-600 flex items-center justify-center mx-auto">
                      <Gift className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-slate-800">No Scratch Cards History Yet</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                        You have not scratched any cards yet. Enter your bill number on the main screen to win guaranteed gifts!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onStartScratchAndWin();
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                    >
                      <span>Scratch a Card Now</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {customerBills.map((bill) => {
                      const voucherCode = `SS-${bill.billNumber}-${bill.prize.id.slice(0, 4).toUpperCase()}`;
                      return (
                        <div
                          key={bill.billNumber}
                          className="p-4 rounded-2xl border border-slate-200 hover:border-pink-300 bg-slate-50/70 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black text-slate-900 text-sm sm:text-base">
                                {bill.prize.name}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-pink-100 text-pink-800 text-[10px] font-bold">
                                {bill.prize.tag}
                              </span>
                              {bill.claimed && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Redeemed</span>
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-slate-500 font-mono flex-wrap">
                              <span>Bill: #{bill.billNumber}</span>
                              <span>•</span>
                              <span>Amount: ₹{bill.billAmount.toFixed(2)}</span>
                              <span>•</span>
                              <span>Code: <strong className="text-slate-800">{voucherCode}</strong></span>
                              {bill.redeemedAt && (
                                <span>• {new Date(bill.redeemedAt).toLocaleDateString()}</span>
                              )}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onCopyVoucher(voucherCode)}
                              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                              title="Copy Voucher Code"
                            >
                              {copiedVoucher === voucherCode ? '✓ Copied' : 'Copy Code'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenStatusModal(bill);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                              title="Share Won Gift to WhatsApp Status"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>Status</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onSendToWhatsApp(bill)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs shadow-xs transition-all cursor-pointer"
                              title="Send to Store WhatsApp 7299399199"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Send WhatsApp</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: BILLS CONVERTED TO POINTS */}
            {activeTab === 'points_bills' && (
              <div>
                {earnedBills.length === 0 ? (
                  <div className="text-center py-10 px-4 rounded-2xl bg-amber-50/40 border border-dashed border-amber-200 space-y-3">
                    <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                      <Receipt className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-slate-800">No SS Coin Bills Found</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                        Bills submitted to claim SS Coins (100 Rs = 1 SS Coin) will be listed here. All past redeemed records are cached on device for offline viewing!
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {earnedBills.map((eb) => (
                      <div
                        key={`customer-earned-${eb.billNumber}`}
                        className="p-4 rounded-2xl border border-amber-200 bg-amber-50/50 hover:border-amber-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-black text-slate-900 text-sm sm:text-base font-mono">
                              Bill #{eb.billNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black flex items-center gap-1">
                              <Coins className="w-3 h-3 text-amber-600" />
                              <span>+{eb.pointsEarned} SS Coins</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                            <span>Amount: ₹{eb.billAmount.toFixed(2)}</span>
                            <span>•</span>
                            <span>Payment: {eb.paymentMethod.toUpperCase()}</span>
                            <span>•</span>
                            <span>{new Date(eb.submittedAt).toLocaleDateString()}</span>
                          </div>

                          <div className="text-[11px] font-bold text-amber-800">
                            Cash Value: ₹{((eb.pointsEarned / 1000) * 100).toFixed(2)} credited to SS Coin Wallet
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>SS Coins Credited</span>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: CASH VOUCHERS */}
            {activeTab === 'cash' && (
              <div>
                {cashVouchers.length === 0 ? (
                  <div className="text-center py-10 px-4 rounded-2xl bg-amber-50/40 border border-dashed border-amber-200 space-y-3">
                    <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                      <Coins className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-slate-800">No Cash Vouchers Generated Yet</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                        You have <strong className="text-slate-800">{customer.points} SS Coins</strong>! Convert 1,000 SS Coins into a guaranteed <strong>₹100 Cash Discount Voucher</strong> to save on groceries.
                      </p>
                    </div>
                    {customer.points >= 1000 && (
                      <button
                        type="button"
                        onClick={() => onClaimCash(1000)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>Claim ₹100 Cash Voucher Now</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {customer.points >= 1000 && (
                      <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-black text-emerald-900">
                            You have {customer.points} SS Coins available!
                          </p>
                          <p className="text-[11px] text-emerald-700">
                            Redeem 1,000 SS Coins to get an instant ₹100 discount coupon.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onClaimCash(1000)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shrink-0 cursor-pointer shadow-xs"
                        >
                          + Claim ₹100
                        </button>
                      </div>
                    )}

                    {cashVouchers.map((v) => {
                      const isUsed = v.status === 'used';
                      return (
                        <div
                          key={v.id}
                          className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            isUsed
                              ? 'bg-slate-50/80 border-slate-200 opacity-75'
                              : 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-300'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`font-black text-base font-mono ${
                                  isUsed ? 'line-through text-slate-500' : 'text-emerald-700'
                                }`}
                              >
                                ₹{v.cashAmount}.00 Cash Discount
                              </span>
                              {isUsed ? (
                                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase flex items-center gap-1">
                                  <Ban className="w-3 h-3 text-rose-600" />
                                  <span>Used (பயன்படுத்தப்பட்டது)</span>
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase flex items-center gap-1">
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span>Active Voucher</span>
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                                One-Time Use
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-xs text-slate-500 font-mono flex-wrap">
                              <span>Code: <strong className="text-slate-800">{v.code}</strong></span>
                              <span>•</span>
                              <span>SS Coins: {v.pointsRedeemed} SS Coins</span>
                              <span>•</span>
                              <span>{new Date(v.createdAt).toLocaleDateString()}</span>
                              {isUsed && v.usedAt && (
                                <span className="text-rose-600">
                                  (Used on {new Date(v.usedAt).toLocaleDateString()})
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onCopyVoucher(v.code)}
                              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                              title="Copy Voucher Code"
                            >
                              {copiedVoucher === v.code ? '✓ Copied' : 'Copy Code'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenCashVoucherStatus(v);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                              title="Share to WhatsApp Status"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>Status</span>
                            </button>

                            {!isUsed && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onSendCashVoucherWhatsApp(v)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                                  title="Send Voucher to WhatsApp 72993 99199"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  <span>Send</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => onUseVoucher(v.code)}
                                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                                  title="Mark voucher as used at store counter"
                                >
                                  <span>Use at Counter</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            {/* TAB 4: PERSON-TO-PERSON COIN TRANSFERS */}
            {activeTab === 'transfers' && (
              <div>
                {coinTransfers.length === 0 ? (
                  <div className="text-center py-10 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 space-y-3">
                    <div className="w-12 h-12 rounded-full bg-pink-100 text-[#E6007E] flex items-center justify-center mx-auto">
                      <Send className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-slate-800">No Coin Transfers Yet</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                        SS Coins transferred to or received from other members, QR scans, or Wallet to Bill to Win transfers will appear here with complete details.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {coinTransfers.map((tr) => {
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
                          ? 'Wallet -> Bill to Win'
                          : 'Wallet Transfer';
                      const waText =
                        `🪙 *SS SUPER MARKET — COIN TRANSFER RECEIPT*\n` +
                        `Ref ID: ${tr.id}\n` +
                        `From: ${tr.fromName} (+91 ${tr.fromPhone})\n` +
                        (isSelfBtw
                          ? `Destination: My Bill to Win Progress\n`
                          : `To: ${tr.toName} (+91 ${tr.toPhone})\nDestination: ${
                              tr.destination === 'bill_to_win' ? 'Bill to Win' : 'SS Coin Wallet'
                            }\n`) +
                        `Coins: ${tr.coins.toLocaleString()} SS Coins\n` +
                        `Date: ${new Date(tr.createdAt).toLocaleString('en-IN')}`;

                      return (
                        <div
                          key={tr.id}
                          className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5"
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
                                <p className="font-black text-slate-900 text-sm truncate">
                                  {isSelfBtw
                                    ? 'My Wallet → My Bill to Win'
                                    : isSender
                                    ? `Sent to ${tr.toName}`
                                    : `Received from ${tr.fromName}`}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                  <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-800 font-bold">
                                    {tr.destination === 'bill_to_win'
                                      ? 'Bill to Win'
                                      : 'SS Coin Wallet'}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 font-semibold">
                                    {channelLabel}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span
                                className={`text-sm font-black font-mono tabular-nums block ${
                                  isSender ? 'text-rose-700' : 'text-emerald-700'
                                }`}
                              >
                                {isSender ? '-' : '+'}
                                {tr.coins.toLocaleString()} SS Coins
                              </span>
                              <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                                ≈ ₹{((tr.coins / 1000) * 100).toFixed(2)}
                              </span>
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
                                {isSelfBtw ? 'Bill to Win Progress' : tr.toName}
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
                              onClick={() => {
                                navigator.clipboard?.writeText(tr.id);
                                setCopiedTransferId(tr.id);
                                setTimeout(() => setCopiedTransferId(null), 2000);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                            >
                              {copiedTransferId === tr.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedTransferId === tr.id ? 'Copied' : 'Copy Ref'}</span>
                            </button>

                            <a
                              href={`https://wa.me/?text=${encodeURIComponent(waText)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Share Receipt</span>
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="p-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50 shrink-0">
            <span className="text-xs text-slate-500 font-medium">
              Scratches: <strong className="text-slate-800 font-mono">{customerBills.length}</strong> • Transfers: <strong className="text-slate-800 font-mono">{coinTransfers.length}</strong> • Cash Vouchers: <strong className="text-slate-800 font-mono">{cashVouchers.length}</strong>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
            >
              Close (மூடு)
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
