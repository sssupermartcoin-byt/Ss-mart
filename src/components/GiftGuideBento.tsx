import React from 'react';
import { Star, Gift, ShoppingBag } from 'lucide-react';

interface GiftGuideBentoProps {
  currentAmount?: number;
}

export const GiftGuideBento: React.FC<GiftGuideBentoProps> = ({ currentAmount = 0 }) => {
  const isTier1 = currentAmount >= 99 && currentAmount <= 149;
  const isTier2 = currentAmount >= 150 && currentAmount <= 299;
  const isTier3 = currentAmount >= 300 && currentAmount <= 699;
  const isTier4 = currentAmount >= 700 && currentAmount <= 999;
  const isTier5 = currentAmount >= 1000 && currentAmount <= 1499;
  const isTier6 = currentAmount >= 1500 && currentAmount <= 1999;
  const isTier7 = currentAmount >= 2000;

  return (
    <aside className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-6 flex flex-col justify-between h-full">
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
          <span>Gift Guide & Tiers</span>
        </h2>

        <div className="space-y-3">
          {/* Tier 7: ₹2000+ Super Tier */}
          <div
            className={`p-3 bg-slate-50 rounded-2xl border-l-4 transition-all ${
              isTier7
                ? 'border-purple-600 bg-purple-50/70 ring-2 ring-purple-400/40 shadow-xs'
                : 'border-purple-500'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black text-purple-700 uppercase tracking-wider">
                Tier 7: ₹2000+ Super Tier
              </p>
              {isTier7 && (
                <span className="text-[9px] font-extrabold uppercase bg-purple-200 text-purple-900 px-1.5 py-0.2 rounded">
                  Active Tier
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-800 mt-1">
              Swastik 100g Ghee / Swastik 50g Perungayam Set / Gulab Jamun Set / Ditok Harpic (1 pc) / Koyas Cup Sambrani 10 pcs Box
            </p>
          </div>

          {/* Tier 6: ₹1500 - ₹1999 */}
          <div
            className={`p-3 bg-slate-50 rounded-2xl border-l-4 transition-all ${
              isTier6
                ? 'border-fuchsia-600 bg-fuchsia-50/70 ring-2 ring-fuchsia-400/40 shadow-xs'
                : 'border-fuchsia-500'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black text-fuchsia-700 uppercase tracking-wider">
                Tier 6: ₹1500 - ₹1999
              </p>
              {isTier6 && (
                <span className="text-[9px] font-extrabold uppercase bg-fuchsia-200 text-fuchsia-900 px-1.5 py-0.2 rounded">
                  Active Tier
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-800 mt-1">
              Swastik 100g Ghee / Gulab Jamun Mix (Aachi 1 pc) / Koyas Cup Sambrani 10 pcs / Campa 2.5L Juice
            </p>
          </div>

          {/* Tier 5: ₹1000 - ₹1499 */}
          <div
            className={`p-3 bg-slate-50 rounded-2xl border-l-4 transition-all ${
              isTier5
                ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-400/40 shadow-xs'
                : 'border-indigo-500'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black text-indigo-700 uppercase tracking-wider">
                Tier 5: ₹1000 - ₹1499
              </p>
              {isTier5 && (
                <span className="text-[9px] font-extrabold uppercase bg-indigo-200 text-indigo-900 px-1.5 py-0.2 rounded">
                  Active Tier
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-800 mt-1">
              Koyas Cup Sambrani 10 pcs (1 Box) / Swastik 50g Ghee (1p) / Campa 500ml Juice
            </p>
          </div>

          {/* Tier 4: ₹700 - ₹999 */}
          <div
            className={`p-3 bg-slate-50 rounded-2xl border-l-4 transition-all ${
              isTier4
                ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-400/40 shadow-xs'
                : 'border-blue-500'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black text-blue-700 uppercase tracking-wider">
                Tier 4: ₹700 - ₹999
              </p>
              {isTier4 && (
                <span className="text-[9px] font-extrabold uppercase bg-blue-200 text-blue-900 px-1.5 py-0.2 rounded">
                  Active Tier
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-800 mt-1">
              Swastik 50ml Ghee (1) / Koyas 5 pcs Sambrani
            </p>
          </div>

          {/* Tier 3: ₹300 - ₹699 */}
          <div
            className={`p-3 bg-slate-50 rounded-2xl border-l-4 transition-all ${
              isTier3
                ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-400/40 shadow-xs'
                : 'border-emerald-500'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black text-emerald-700 uppercase tracking-wider">
                Tier 3: ₹300 - ₹699
              </p>
              {isTier3 && (
                <span className="text-[9px] font-extrabold uppercase bg-emerald-200 text-emerald-900 px-1.5 py-0.2 rounded">
                  Active Tier
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-800 mt-1">
              Medimix Shampoo (16 pcs) / Swastik Garlic Paste ₹5 (5 pcs)
            </p>
          </div>

          {/* Tier 2: ₹150 - ₹299 */}
          <div
            className={`p-3 bg-slate-50 rounded-2xl border-l-4 transition-all ${
              isTier2
                ? 'border-amber-600 bg-amber-50/70 ring-2 ring-amber-400/40 shadow-xs'
                : 'border-amber-500'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black text-amber-700 uppercase tracking-wider">
                Tier 2: ₹150 - ₹299
              </p>
              {isTier2 && (
                <span className="text-[9px] font-extrabold uppercase bg-amber-200 text-amber-900 px-1.5 py-0.2 rounded">
                  Active Tier
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-800 mt-1">
              Better Luck Next Time / Wallet 5 SS Coins / Medimix Shampoo ₹2 (1 Saram)
            </p>
          </div>

          {/* Tier 1: ₹99 - ₹149 */}
          <div
            className={`p-3 bg-slate-50 rounded-2xl border-l-4 transition-all ${
              isTier1
                ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-400/40 shadow-xs'
                : 'border-teal-500'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black text-teal-700 uppercase tracking-wider">
                Tier 1: ₹99 - ₹149
              </p>
              {isTier1 && (
                <span className="text-[9px] font-extrabold uppercase bg-teal-200 text-teal-900 px-1.5 py-0.2 rounded">
                  Active Tier
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-800 mt-1">
              Better Luck Next Time (Max Chance) / Wallet 5 SS Coins
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100 text-center">
        <p className="text-[11px] text-slate-500 leading-tight">
          Thanks for choosing <br />
          <strong className="text-slate-800 uppercase font-black tracking-wide">SS Super Market</strong>
        </p>
        <a
          href="https://sssmart.in"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-bold text-fuchsia-600 hover:text-fuchsia-700 mt-1"
        >
          <ShoppingBag className="w-3 h-3" />
          <span>sssmart.in</span>
        </a>
      </div>
    </aside>
  );
};
