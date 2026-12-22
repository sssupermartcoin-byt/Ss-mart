import React from 'react';
import { SSLogo } from './SSLogo';
import { ShoppingBag, RefreshCw, Truck, ArrowLeft, HeartHandshake, Sparkles } from 'lucide-react';

interface LowAmountNoticeProps {
  billNumber: string;
  billAmount: number;
  onTryAgain: () => void;
  onChangeAmount: () => void;
}

export const LowAmountNotice: React.FC<LowAmountNoticeProps> = ({
  billNumber,
  billAmount,
  onTryAgain,
  onChangeAmount
}) => {
  const neededMore = Math.max(0, 99 - billAmount);

  return (
    <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-6 sm:p-8 text-center flex flex-col justify-between h-full">
      <div>
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
          <HeartHandshake className="w-7 h-7" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Better Luck Next Time!
        </h2>

        {/* Required promotional motto */}
        <div className="my-5 p-4 rounded-2xl bg-fuchsia-50/80 border border-fuchsia-200 text-fuchsia-950">
          <p className="text-base sm:text-lg font-black tracking-tight text-fuchsia-900">
            &ldquo;More shop, more rewards, more savings in SS Super Market&rdquo;
          </p>
          <p className="text-xs text-fuchsia-700 mt-1">
            🎁 <strong>Special Store Offer:</strong> Scratch cards unlock on purchases of <strong>₹99 and above</strong>.
          </p>
        </div>

        {/* Bill summary details */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 text-xs text-left mb-6">
          <div className="flex justify-between">
            <span className="text-slate-500">Bill Number:</span>
            <span className="font-mono font-bold text-slate-800">{billNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Entered Amount:</span>
            <span className="font-mono font-bold text-rose-600">₹{billAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold">
            <span className="text-slate-600">Needed for Scratch Gift:</span>
            <span className="text-emerald-700">Just ₹{neededMore.toFixed(2)} more</span>
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div className="space-y-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onChangeAmount}
            className="flex-1 py-3 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Edit Amount</span>
          </button>
          <button
            type="button"
            onClick={onTryAgain}
            className="flex-1 py-3 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>New Bill</span>
          </button>
        </div>

        <a
          href="https://sssmart.in"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-3.5 px-4 bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white rounded-2xl font-bold text-xs sm:text-sm shadow-md shadow-fuchsia-200 flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Shop Online at sssmart.in</span>
        </a>
      </div>
    </div>
  );
};
