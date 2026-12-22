import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Headphones,
  Phone,
  MessageCircle,
  Clock,
  Truck,
  ShieldCheck,
  Store,
  MapPin,
  Gift,
  Briefcase,
  ExternalLink,
  ChevronRight,
  X,
  Sparkles,
  HelpCircle,
  Star
} from 'lucide-react';
import { CustomerAccount } from '../types';
import { hasCustomerGivenReview } from '../utils/prizeEngine';

interface CustomerHubServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerAccount;
  onOpenStaffApplication?: () => void;
  onOpenScratch?: () => void;
  onOpenShopping?: () => void;
  onOpenGoogleReview?: () => void;
}

export const CustomerHubServicesModal: React.FC<CustomerHubServicesModalProps> = ({
  isOpen,
  onClose,
  customer,
  onOpenStaffApplication,
  onOpenScratch,
  onOpenShopping,
  onOpenGoogleReview
}) => {
  if (!isOpen) return null;

  const handleWhatsAppCare = () => {
    const text = encodeURIComponent(
      `🙏 *வணக்கம் SS SUPER MARKET உதவி மையம்* 🙏\n\n` +
      `நான் SS Super Market வாடிக்கையாளர்.\n` +
      `👤 *பெயர்:* ${customer.name || 'Valued Customer'}\n` +
      `📱 *மொபைல்:* +91 ${customer.whatsappNumber}\n\n` +
      `எனக்கு கீழ்க்கண்ட உதவி தேவைப்படுகிறது:\n` +
      `(தயவுசெய்து உங்கள் கேள்வியை இங்கே தட்டச்சு செய்யவும்)\n\n` +
      `Store: sssmart.in | Support: +91 72993 99199`
    );
    window.open(`https://wa.me/917299399199?text=${text}`, '_blank');
  };

  const handleCallCare = () => {
    window.open('tel:+917299399199', '_self');
  };

  const hasCompletedReview =
    customer.hasGivenReview ||
    customer.completedTasks?.googleReview ||
    hasCustomerGivenReview(customer.whatsappNumber);

  const servicesList = [
    {
      title: 'WhatsApp Customer Care (வாட்ஸ்அப் உதவி)',
      tamilSubtitle: 'ஆர்டர், பொருட்கள் மற்றும் பரிசு உதவிகளுக்கு நேரடி வாட்ஸ்அப் உதவி',
      icon: MessageCircle,
      color: 'from-emerald-500 to-green-600',
      badge: 'Online 24/7',
      action: handleWhatsAppCare
    },
    ...(!hasCompletedReview
      ? [
          {
            title: 'Rate on Google Review (கூகுள் மதிப்பீடு)',
            tamilSubtitle: 'எங்கள் சேவையை 5★ மதிப்பிட்டு 50 போனஸ் லாயல்டி நாணயங்களை வெல்லுங்கள்',
            icon: Star,
            color: 'from-amber-500 to-orange-500',
            badge: 'Rate & Win',
            action: onOpenGoogleReview
          }
        ]
      : []),
    {
      title: 'Store Timings (கடை திறக்கும் நேரம்)',
      tamilSubtitle: 'காலை 7:00 AM முதல் இரவு 10:30 PM வரை (ஆண்டு முழுவதும் 365 நாட்களும்)',
      icon: Clock,
      color: 'from-amber-500 to-orange-600',
      badge: 'Open Daily',
      action: null
    },
    {
      title: 'Express 2-Hour Delivery (உடனடி டெலிவரி)',
      tamilSubtitle: 'உங்கள் இல்லத்திற்கே 2 மணி நேரத்தில் விரைவாக பாதுகாப்பாக டெலிவரி',
      icon: Truck,
      color: 'from-blue-500 to-indigo-600',
      badge: 'Doorstep',
      action: null
    },
    {
      title: '100% Fresh & Exchange Policy (தர உத்தரவாதம்)',
      tamilSubtitle: 'அனைத்து மளிகை பொருட்களுக்கும் தரம் மற்றும் சுவை உத்தரவாதம்',
      icon: ShieldCheck,
      color: 'from-teal-500 to-emerald-600',
      badge: 'Guaranteed',
      action: null
    },
    {
      title: 'Scratch Card & Win Help (பரிசு உதவி)',
      tamilSubtitle: 'ஒவ்வொரு ₹99+ பில்லுக்கும் நிச்சயம் பரிசு & கவுண்ட்டர் கிளைம் உதவி',
      icon: Gift,
      color: 'from-fuchsia-500 to-rose-600',
      badge: 'Instant Gifts',
      action: onOpenScratch
    }
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto relative text-left"
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-xs z-10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                  Customer Hub Services
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  வாடிக்கையாளர் சேவைகள் &amp; நேரடி உதவி மையம்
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

          <div className="p-6 space-y-4">
            {/* Quick Contact Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleWhatsAppCare}
                className="p-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Care</span>
              </button>

              <button
                type="button"
                onClick={handleCallCare}
                className="p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-md shadow-slate-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <Phone className="w-4 h-4" />
                <span>Call: 72993 99199</span>
              </button>
            </div>

            {/* Services Options List */}
            <div className="space-y-2.5">
              {servicesList.map((svc, idx) => {
                const Icon = svc.icon;
                const isClickable = !!svc.action;

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      if (svc.action) {
                        svc.action();
                        onClose();
                      }
                    }}
                    className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                      isClickable
                        ? 'bg-white border-slate-200/90 hover:border-indigo-300 hover:bg-indigo-50/20 cursor-pointer shadow-2xs hover:shadow-xs'
                        : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${svc.color} text-white flex items-center justify-center shrink-0 shadow-xs`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs sm:text-sm font-black text-slate-900">
                            {svc.title}
                          </h4>
                          <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                            {svc.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-snug">
                          {svc.tamilSubtitle}
                        </p>
                      </div>
                    </div>

                    {isClickable && (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Store Location Footnote */}
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-start gap-3">
              <Store className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div className="text-xs text-indigo-950 space-y-0.5">
                <span className="font-bold block">SS Super Market • Salem &amp; Online Delivery</span>
                <span className="text-indigo-800/80 block text-[11px]">
                  தரமான மளிகைப் பொருட்கள், தூய நல்லெண்ணெய், அரிசி &amp; வீட்டு உபயோகப் பொருட்கள் சிறந்த விலையில்!
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
