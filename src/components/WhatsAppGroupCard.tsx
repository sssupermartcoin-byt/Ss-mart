import React, { useState } from 'react';
import { CustomerAccount } from '../types';
import { MessageCircle, CheckCircle2, Users, ExternalLink, Sparkles, Send, BellRing } from 'lucide-react';
import { soundEffects } from '../utils/audioEffects';

export const OFFICIAL_WHATSAPP_GROUP_LINK =
  'https://chat.whatsapp.com/FsnsM6OyIBF29PnCgq3Y5H?s=cl&p=a&mlu=4&ilr=4';

interface WhatsAppGroupCardProps {
  customer?: CustomerAccount | null;
  className?: string;
  variant?: 'card' | 'compact' | 'banner';
}

export const WhatsAppGroupCard: React.FC<WhatsAppGroupCardProps> = ({
  customer,
  className = '',
  variant = 'card'
}) => {
  const [requested, setRequested] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('ss_whatsapp_group_joined');
      return raw === 'true';
    } catch {
      return false;
    }
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [phoneInput, setPhoneInput] = useState(customer?.whatsappNumber && customer.whatsappNumber !== 'Guest' ? customer.whatsappNumber : '');
  const [nameInput, setNameInput] = useState(customer?.name || '');

  const handleJoinClick = () => {
    try {
      soundEffects.playNotificationChime();
    } catch {}

    const phone = (customer?.whatsappNumber && customer.whatsappNumber !== 'Guest')
      ? customer.whatsappNumber
      : phoneInput.replace(/[^0-9]/g, '') || 'Customer';

    // Record request locally for admin review
    try {
      const existingRaw = localStorage.getItem('ss_whatsapp_group_requests');
      const requests = existingRaw ? JSON.parse(existingRaw) : [];
      requests.unshift({
        id: `req-${Date.now()}`,
        phone,
        name: customer?.name || nameInput || 'Customer',
        timestamp: new Date().toISOString(),
        groupLink: OFFICIAL_WHATSAPP_GROUP_LINK
      });
      localStorage.setItem('ss_whatsapp_group_requests', JSON.stringify(requests));
      localStorage.setItem('ss_whatsapp_group_joined', 'true');
    } catch {
      //
    }

    setRequested(true);
    setIsModalOpen(false);

    // Open official WhatsApp Group Invite Link
    window.open(OFFICIAL_WHATSAPP_GROUP_LINK, '_blank');
  };

  if (variant === 'compact') {
    return (
      <a
        href={OFFICIAL_WHATSAPP_GROUP_LINK}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          localStorage.setItem('ss_whatsapp_group_joined', 'true');
          setRequested(true);
        }}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-bold text-xs shadow-md shadow-emerald-500/25 transition-all cursor-pointer ${className}`}
        title="Join Official SS Super Market WhatsApp Group"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        <span>Join WhatsApp Group (குழுவில் சேர)</span>
      </a>
    );
  }

  return (
    <>
      <div
        className={`relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-emerald-950 via-[#062e1e] to-stone-950 border-2 border-emerald-400/50 shadow-xl p-4 sm:p-5 text-white select-none transition-all hover:border-emerald-300 ${className}`}
      >
        {/* Glow Effects */}
        <div className="pointer-events-none absolute -right-8 -top-8 w-36 h-36 rounded-full bg-emerald-500/20 blur-2xl" />
        <div className="pointer-events-none absolute -left-8 -bottom-8 w-36 h-36 rounded-full bg-teal-500/15 blur-2xl" />

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-lg">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/25 text-emerald-300 text-[10px] font-black uppercase tracking-wider border border-emerald-400/40">
                <Users className="w-3 h-3 text-emerald-300" />
                <span>Official SS VIP WhatsApp Group</span>
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            </div>

            <h4 className="text-sm sm:text-base font-black text-emerald-100 flex items-center gap-1.5">
              <span>WhatsApp Group-ல் சேர Request கொடுங்கள்!</span>
            </h4>

            <p className="text-xs text-emerald-200/90 leading-relaxed font-medium">
              தினசரி சிறப்பு ஆஃபர்கள், 50% தள்ளுபடி பொருட்கள், புத்தாண்டு பரிசு கார்டுகள் மற்றும் உடனடி அப்டேட்டுகளை WhatsApp-ல் உடனுக்குடன் பெறுங்கள்!
            </p>
          </div>

          <div className="shrink-0 w-full sm:w-auto flex flex-col gap-1.5">
            <button
              type="button"
              id="btn-join-whatsapp-group"
              onClick={handleJoinClick}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-black text-xs sm:text-sm shadow-lg shadow-emerald-600/30 active:scale-95 transition-all cursor-pointer border border-emerald-300/40"
              title="Join SS Super Market WhatsApp Group Now"
            >
              <MessageCircle className="w-4 h-4 fill-white text-emerald-700" />
              <span>{requested ? 'குழுவை திறக்க (Open Group) →' : 'குழுவில் இணைய Request செய்க →'}</span>
            </button>

            {requested && (
              <span className="text-[10px] font-bold text-emerald-300 text-center flex items-center justify-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Request கொடுக்கப்பட்டது (Joined)</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
