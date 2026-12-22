import React, { useState } from 'react';
import {
  ShoppingBag,
  Truck,
  Sparkles,
  X,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Percent,
  Phone,
  MessageCircle
} from 'lucide-react';

interface OnlineShoppingComingSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenStorePreview?: () => void;
}

export const OnlineShoppingComingSoonModal: React.FC<OnlineShoppingComingSoonModalProps> = ({
  isOpen,
  onClose,
  onOpenStorePreview
}) => {
  const [notified, setNotified] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 animate-scaleUp relative">
        {/* Banner Header */}
        <div className="relative bg-gradient-to-br from-emerald-600 via-teal-700 to-slate-900 p-6 text-white text-center">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Badge */}
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider mb-2 shadow-xs animate-bounce">
            <Sparkles className="w-3.5 h-3.5 text-slate-950" />
            <span>Coming Soon • விரைவில்</span>
          </span>

          <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mx-auto mb-2 text-amber-300 shadow-inner">
            <ShoppingBag className="w-9 h-9" />
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-white">
            SS Super Market Online Shopping
          </h3>
          <p className="text-xs text-emerald-200 font-medium mt-1">
            வீட்டிலிருந்தே மளிகை சாமான்களை ஆர்டர் செய்து 2 மணி நேரத்தில் பெற்றிடுங்கள்!
          </p>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Key Features */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col items-center text-center">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-1.5 shadow-xs">
                <Truck className="w-5 h-5" />
              </div>
              <h5 className="text-xs font-black text-slate-900">2-Hour Delivery</h5>
              <p className="text-[10px] text-slate-600 mt-0.5">மின்னல் வேக டோர்ஸ்டெப் டெலிவரி</p>
            </div>

            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col items-center text-center">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center mb-1.5 shadow-xs">
                <Percent className="w-5 h-5" />
              </div>
              <h5 className="text-xs font-black text-slate-900">Store Best Prices</h5>
              <p className="text-[10px] text-slate-600 mt-0.5">சூப்பர் மார்க்கெட் நேரடி விலை</p>
            </div>

            <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col items-center text-center">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center mb-1.5 shadow-xs">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h5 className="text-xs font-black text-slate-900">100% Fresh Guarantee</h5>
              <p className="text-[10px] text-slate-600 mt-0.5">தரமான நவதானியங்கள் & காய்கறிகள்</p>
            </div>

            <div className="p-3 rounded-2xl bg-fuchsia-50 border border-fuchsia-200 flex flex-col items-center text-center">
              <div className="w-9 h-9 rounded-xl bg-fuchsia-600 text-white flex items-center justify-center mb-1.5 shadow-xs">
                <Sparkles className="w-5 h-5" />
              </div>
              <h5 className="text-xs font-black text-slate-900">SS Coins</h5>
              <p className="text-[10px] text-slate-600 mt-0.5">ஒவ்வொரு ஆர்டரிலும் SS Coin</p>
            </div>
          </div>

          {/* Direct WhatsApp Ordering Assistance */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black text-slate-900">உடனடி ஹோம் டெலிவரி தேவைப்படுகிறதா?</p>
              <p className="text-[11px] text-slate-500">வாட்ஸ்அப் மூலம் இப்போதே ஆர்டர் செய்திடுங்கள்.</p>
            </div>
            <a
              href="https://wa.me/917299399199?text=Hello%20SS%20Super%20Market,%20I%20want%20to%20place%20a%20grocery%20order%20for%20home%20delivery."
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-xs transition-colors shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
              <span>72993 99199</span>
            </a>
          </div>

          {/* Action buttons */}
          <div className="space-y-2 pt-1">
            {onOpenStorePreview && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStorePreview();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-300 transition-colors cursor-pointer"
              >
                Browse Preview Store Catalog (பொருட்கள் முன்னோட்டம்)
              </button>
            )}

            {notified ? (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>அறிவிப்பு பதிவு செய்யப்பட்டது! ஆன்லைன் ஷாப்பிங் தொடங்கும் போது தகவல் வரும்.</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setNotified(true)}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-slate-800 hover:from-emerald-700 hover:to-slate-900 text-white font-black text-xs shadow-md shadow-emerald-200 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <Clock className="w-4 h-4" />
                <span>Notify Me When Live (தொடங்கும் போது எனக்கு தெரிவிக்கவும்)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
