import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CustomerAccount } from '../types';
import {
  WALLET_REDEEM_GIFTS,
  WalletRedeemGift,
  GiftClaimRecord,
  getGiftClaims,
  redeemPointsForGift,
  getCurrentCustomer
} from '../utils/prizeEngine';
import {
  X,
  Gift,
  Coins,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  MessageCircle,
  Lock,
  Sparkles,
  Receipt
} from 'lucide-react';

interface PointToWinModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerAccount;
  onPointsUpdated: (updatedCustomer: CustomerAccount) => void;
  onOpenBillToEarn?: () => void;
}

export const PointToWinModal: React.FC<PointToWinModalProps> = ({
  isOpen,
  onClose,
  customer,
  onPointsUpdated,
  onOpenBillToEarn
}) => {
  const [confirmGift, setConfirmGift] = useState<WalletRedeemGift | null>(null);
  const [latestClaim, setLatestClaim] = useState<GiftClaimRecord | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [claimsHistory, setClaimsHistory] = useState<GiftClaimRecord[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const currentPoints = customer.points || 0;

  useEffect(() => {
    if (isOpen) {
      setClaimsHistory(getGiftClaims(customer.whatsappNumber));
      setErrorNotice(null);
    }
  }, [isOpen, customer.whatsappNumber, customer.points]);

  if (!isOpen) return null;

  const handleConfirmClaim = () => {
    if (!confirmGift) return;
    setErrorNotice(null);

    const res = redeemPointsForGift(customer.whatsappNumber, confirmGift.id);
    if (res.success && res.claim) {
      const fresh = getCurrentCustomer();
      const updatedCustomer: CustomerAccount = fresh
        ? fresh
        : {
            ...customer,
            points: typeof res.remainingPoints === 'number' ? res.remainingPoints : Math.max(0, currentPoints - confirmGift.pointsRequired)
          };

      onPointsUpdated(updatedCustomer);
      setClaimsHistory(getGiftClaims(customer.whatsappNumber));
      setLatestClaim(res.claim);
      setConfirmGift(null);
    } else {
      setErrorNotice(res.error || 'Could not redeem reward. Please check your wallet balance.');
      setConfirmGift(null);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleWhatsAppClaim = (claim: GiftClaimRecord) => {
    const boxLabel = claim.boxNumber ? `Box ${claim.boxNumber} - ` : '';
    const text = encodeURIComponent(
      `🎁 *SS Super Market — SS Coin Gifts Claim* 🎁\n\n` +
      `Hello SS Super Market Team, I redeemed a reward using my SS Coins:\n\n` +
      `📦 *Reward:* ${boxLabel}${claim.giftName} (${claim.tamilName})\n` +
      `🪙 *SS Coins Deducted:* ${claim.pointsDeducted.toLocaleString()} SS Coins\n` +
      `🎟️ *Claim Code:* ${claim.claimCode}\n` +
      `👤 *Customer:* ${customer.name || 'Valued Member'}\n` +
      `📱 *Mobile:* +91 ${customer.whatsappNumber}\n\n` +
      `Please verify my claim code for store pickup / delivery. Thank you!`
    );
    window.open(`https://wa.me/917299399199?text=${text}`, '_blank');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ptw-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.25 }}
        className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl sm:rounded-3xl bg-[#faf7f2] border border-amber-300/80 shadow-2xl overflow-hidden text-slate-900"
      >
        {/* Classic Vault Header */}
        <div className="bg-gradient-to-r from-slate-950 via-[#161229] to-slate-900 text-white px-4 py-4 sm:px-6 sm:py-5 border-b border-amber-400/40 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
                  <Gift className="w-4 h-4" />
                </span>
                <div>
                  <h2 id="ptw-modal-title" className="text-lg sm:text-xl font-black tracking-tight text-amber-100 leading-tight">
                    SS Coin Gifts — Classic Boxes (1 to 5)
                  </h2>
                  <p className="text-[11px] sm:text-xs text-amber-300/90 font-semibold">
                    உங்கள் வாலெட் SS Coins பயன்படுத்தி 1 முதல் 5 வரையிலான பரிசுகளைப் பெறுங்கள்
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
              aria-label="Close SS Coin Gifts"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Live SS Coin Balance Bar */}
          <div className="mt-3.5 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-sm shrink-0">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-300 font-bold">
                  Available SS Coin Balance
                </p>
                <p className="text-base sm:text-lg font-black text-amber-300 tabular-nums leading-tight">
                  {currentPoints.toLocaleString()} SS Coins{' '}
                  <span className="text-xs font-bold text-slate-300">
                    (₹{((currentPoints / 1000) * 100).toFixed(2)})
                  </span>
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
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Claim More SS Coins</span>
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-5">
          {/* Error Banner (if balance insufficient or error) */}
          <AnimatePresence>
            {errorNotice && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorNotice(null)}
                  className="text-rose-500 hover:text-rose-800 p-1 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Latest Claim Confirmation Receipt Banner */}
          <AnimatePresence>
            {latestClaim && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-black text-emerald-950">
                        Reward Claimed! Box {latestClaim.boxNumber} — {latestClaim.giftName}
                      </p>
                      <p className="text-xs text-emerald-800 font-medium mt-0.5">
                        <strong className="tabular-nums">{latestClaim.pointsDeducted.toLocaleString()} SS Coins</strong> deducted from your Wallet. Remaining balance:{' '}
                        <strong className="tabular-nums">{currentPoints.toLocaleString()} SS Coins</strong>.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLatestClaim(null)}
                    className="text-emerald-600 hover:text-emerald-900 p-1 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-emerald-200/80">
                  <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-emerald-200">
                    <span className="text-[11px] font-bold text-slate-500 uppercase">Code:</span>
                    <span className="font-mono text-sm font-black text-emerald-900 tracking-wider">
                      {latestClaim.claimCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(latestClaim.claimCode)}
                      className="p-1 rounded-md hover:bg-emerald-50 text-emerald-700 cursor-pointer"
                      title="Copy Claim Code"
                    >
                      {copiedCode === latestClaim.claimCode ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleWhatsAppClaim(latestClaim)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-2 shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Send Claim to WhatsApp</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 1 to 5 Classic Reward Boxes Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            {WALLET_REDEEM_GIFTS.map((gift) => {
              const isComingSoon = gift.status === 'coming_soon';
              const canClaim = !isComingSoon && currentPoints >= gift.pointsRequired;
              const pointsNeeded = Math.max(0, gift.pointsRequired - currentPoints);

              return (
                <div
                  key={gift.id}
                  className={`group rounded-2xl bg-white border transition-all flex flex-col overflow-hidden shadow-xs ${
                    isComingSoon
                      ? 'border-slate-200/90 opacity-90'
                      : canClaim
                        ? 'border-amber-300 hover:border-amber-500 hover:shadow-md'
                        : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  {/* Classic Box Header Strip */}
                  <div
                    className={`px-3 py-2 border-b flex items-center justify-between gap-1.5 ${
                      isComingSoon
                        ? 'bg-slate-100 border-slate-200 text-slate-600'
                        : canClaim
                          ? 'bg-amber-50/90 border-amber-200/80 text-amber-950'
                          : 'bg-stone-50 border-stone-200/70 text-stone-700'
                    }`}
                  >
                    <span className="text-[11px] font-black uppercase tracking-wider tabular-nums">
                      Box {String(gift.boxNumber).padStart(2, '0')}
                    </span>
                    <span className="text-[11px] font-black font-mono tabular-nums text-amber-700">
                      {gift.pointsRequired.toLocaleString()} SS Coins
                    </span>
                  </div>

                  {/* Product Studio Image */}
                  <div className="relative aspect-square bg-stone-50 border-b border-stone-100 overflow-hidden">
                    {!brokenImages[gift.id] ? (
                      <img
                        src={gift.imageUrl}
                        alt={gift.name}
                        referrerPolicy="no-referrer"
                        onError={() => setBrokenImages((prev) => ({ ...prev, [gift.id]: true }))}
                        className={`w-full h-full object-cover transition-transform duration-300 ${
                          isComingSoon ? 'grayscale-[30%] opacity-80' : 'group-hover:scale-105'
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 to-stone-100 text-amber-700 p-4 text-center">
                        <Gift className="w-8 h-8 mb-1.5" />
                        <span className="text-[11px] font-bold">{gift.name}</span>
                      </div>
                    )}

                    {isComingSoon && (
                      <div className="absolute inset-x-0 bottom-0 bg-slate-950/85 text-amber-200 py-1.5 px-2 text-center text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1">
                        <Lock className="w-3 h-3" />
                        <span>Coming Soon</span>
                      </div>
                    )}
                  </div>

                  {/* Title & Claim Action */}
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                    <div>
                      <h3 className="text-xs sm:text-sm font-black text-slate-900 leading-snug">
                        {gift.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-stone-500 mt-0.5 leading-tight">
                        {gift.tamilName}
                      </p>
                    </div>

                    {isComingSoon ? (
                      <button
                        type="button"
                        disabled
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-not-allowed whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Coming Soon</span>
                      </button>
                    ) : canClaim ? (
                      <button
                        type="button"
                        onClick={() => {
                          setErrorNotice(null);
                          setConfirmGift(gift);
                        }}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-xs active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>Claim</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setErrorNotice(
                            `Need ${pointsNeeded.toLocaleString()} more SS Coins to claim Box ${gift.boxNumber} (${gift.name}). Claim SS Coins from your shopping bills!`
                          )
                        }
                        className="w-full min-h-[44px] px-2.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200/80 text-stone-600 border border-stone-200 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer tabular-nums whitespace-nowrap"
                      >
                        <span>Need {pointsNeeded.toLocaleString()} SS Coins</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Claimed Rewards History */}
          {claimsHistory.length > 0 && (
            <div className="pt-4 border-t border-stone-200 space-y-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-stone-700">
                My Claimed Rewards ({claimsHistory.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {claimsHistory.slice(0, 6).map((claim) => (
                  <div
                    key={claim.id}
                    className="p-3 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-black text-slate-900 truncate">
                        {claim.boxNumber ? `Box ${claim.boxNumber}: ` : ''}
                        {claim.giftName}
                      </p>
                      <p className="text-[11px] font-mono text-stone-500 mt-0.5 tabular-nums">
                        {claim.claimCode} · -{claim.pointsDeducted.toLocaleString()} SS Coins
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleWhatsAppClaim(claim)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Classic Confirm Claim Dialog Overlay */}
        <AnimatePresence>
          {confirmGift && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.94, opacity: 0 }}
                className="w-full max-w-sm rounded-2xl bg-white border border-amber-300 shadow-2xl p-5 space-y-4 text-slate-900"
              >
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl bg-stone-50 border border-stone-200 overflow-hidden shrink-0">
                    {!brokenImages[confirmGift.id] ? (
                      <img
                        src={confirmGift.imageUrl}
                        alt={confirmGift.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-amber-600">
                        <Gift className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] font-black uppercase tracking-wider text-amber-700">
                      Confirm Box {String(confirmGift.boxNumber).padStart(2, '0')} Claim
                    </p>
                    <h4 className="text-base font-black text-slate-900 leading-tight">
                      {confirmGift.name}
                    </h4>
                    <p className="text-xs font-semibold text-stone-500">
                      {confirmGift.tamilName}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600 font-medium">Current SS Coins</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {currentPoints.toLocaleString()} SS Coins
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-rose-700 font-bold">
                    <span>SS Coins Deducted</span>
                    <span className="font-mono tabular-nums">
                      -{confirmGift.pointsRequired.toLocaleString()} SS Coins
                    </span>
                  </div>
                  <div className="pt-1.5 border-t border-amber-200 flex items-center justify-between font-black text-emerald-800">
                    <span>Balance After Claim</span>
                    <span className="font-mono tabular-nums">
                      {Math.max(0, currentPoints - confirmGift.pointsRequired).toLocaleString()} SS Coins
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setConfirmGift(null)}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmClaim}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 text-xs font-black shadow-sm transition-all cursor-pointer whitespace-nowrap"
                  >
                    Confirm &amp; Claim
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
