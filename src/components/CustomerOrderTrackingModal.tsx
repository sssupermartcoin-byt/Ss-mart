import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Package, Truck, X, ShoppingBag } from 'lucide-react';
import { CustomerAccount } from '../types';
import { CustomerOrderHistoryTracking } from './CustomerOrderHistoryTracking';

interface CustomerOrderTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerAccount;
  onOpenShopping: () => void;
}

export const CustomerOrderTrackingModal: React.FC<CustomerOrderTrackingModalProps> = ({
  isOpen,
  onClose,
  customer,
  onOpenShopping
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto relative text-left"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-xs z-10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                    Live Order Tracking
                  </h3>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Express 2-Hr
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  நேரலை ஆர்டர் நிலை &amp; டெலிவரி பார்ட்னர் விபரம்
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Embedded CustomerOrderHistoryTracking */}
          <div className="p-4 sm:p-6">
            <CustomerOrderHistoryTracking
              customer={customer}
              onOpenShopping={() => {
                onClose();
                onOpenShopping();
              }}
              onBackToAccount={onClose}
            />
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
