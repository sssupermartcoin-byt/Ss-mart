import React from 'react';
import { GiftGuideBento } from './GiftGuideBento';
import { X, Gift } from 'lucide-react';

interface GiftGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAmount?: number;
}

export const GiftGuideModal: React.FC<GiftGuideModalProps> = ({
  isOpen,
  onClose,
  currentAmount = 0
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
            <Gift className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">Prize Tiers & Gift Guide</h3>
            <p className="text-xs text-slate-500">🎁 SS Super Market Special Offer Eligible Gifts</p>
          </div>
        </div>

        <GiftGuideBento currentAmount={currentAmount} />

        <div className="mt-5 pt-3 border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
