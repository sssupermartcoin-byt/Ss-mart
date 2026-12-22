import React, { useState } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { WifiOff, History, Wallet, ChevronUp, ChevronDown, CheckCircle2 } from 'lucide-react';
import { CustomerAccount } from '../types';

interface OfflineIndicatorProps {
  customer?: CustomerAccount | null;
  redeemedCount?: number;
  onOpenBills: () => void;
  onOpenWallet: () => void;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  customer,
  redeemedCount = 0,
  onOpenBills,
  onOpenWallet
}) => {
  const isOnline = useOnlineStatus();
  const [isExpanded, setIsExpanded] = useState(true);

  if (isOnline) {
    return null;
  }

  const currentPoints = customer?.points || 0;
  const cashEquivalent = ((currentPoints / 1000) * 100).toFixed(2);

  return (
    <aside
      aria-label="Offline Mode Notification"
      className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-md z-50 animate-slideUp"
    >
      <div className="bg-slate-900/95 backdrop-blur-md text-white rounded-2xl border border-amber-400/50 shadow-2xl p-3.5 sm:p-4 text-left">
        {/* Top Header Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
            </span>
            <div className="flex items-center gap-1.5">
              <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs sm:text-sm font-black text-amber-300">
                Offline Mode (ஆஃப்லைன் பயன்முறை)
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>

        {/* Expanded Content with Offline Availability */}
        {isExpanded && (
          <div className="mt-2.5 space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              இணைய இணைப்பு இல்லை. உங்கள் <strong className="text-white">முந்தைய ரசீதுகள்</strong> மற்றும்{' '}
              <strong className="text-amber-300">SS Coin இருப்பை</strong> தடையின்றி தொடர்ந்து பார்க்கலாம்.
            </p>

            {/* Quick Offline Actions Grid */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                id="btn-offline-view-bills"
                onClick={onOpenBills}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-black text-xs transition-colors cursor-pointer shadow-xs active:scale-95 text-center"
              >
                <History className="w-3.5 h-3.5" />
                <span>Past Bills ({redeemedCount})</span>
              </button>

              <button
                type="button"
                id="btn-offline-view-points"
                onClick={onOpenWallet}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-colors cursor-pointer shadow-xs active:scale-95 text-center"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>SS Coins: {currentPoints.toLocaleString()}</span>
              </button>
            </div>

            {/* Offline Cache Status Note */}
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Cached offline storage active</span>
              </span>
              {customer && (
                <span className="font-mono text-amber-300/90 font-bold">
                  ₹{cashEquivalent} Cash Value
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
