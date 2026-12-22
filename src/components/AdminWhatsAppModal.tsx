import React, { useState } from 'react';
import { MessageCircle, X, Send, Sparkles, Gift, Check, Phone, User } from 'lucide-react';

interface AdminWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerName?: string;
  customerPhone: string;
  billNumber?: string;
  prizeName?: string;
}

export const AdminWhatsAppModal: React.FC<AdminWhatsAppModalProps> = ({
  isOpen,
  onClose,
  customerName = '',
  customerPhone,
  billNumber = '',
  prizeName = ''
}) => {
  const displayName = customerName.trim() || 'அன்பார்ந்த வாடிக்கையாளர்';
  const cleanPhone = customerPhone.replace(/[^0-9]/g, '');

  const defaultTemplates = [
    {
      id: 'prize_claim',
      title: '🎁 பரிசு கவுண்டரில் தயார் (Prize Ready)',
      text: `வணக்கம் ${displayName}!\n\nSS Super Market சிறப்பு மெகா சலுகையை முன்னிட்டு, உங்களின் பில் எண்: ${billNumber}-க்கு நீங்கள் வென்ற "${prizeName}" பரிசு எங்கள் ஸ்டோர் கவுண்டரில் தயாராக உள்ளது.\n\nநேரில் வந்து உங்கள் பில் மற்றும் இந்த செய்தியை காண்பித்து பரிசைப் பெற்றுக்கொள்ள அன்புடன் அழைக்கிறோம்!\n\nநன்றி,\nSS Super Market,\nஆன்லைன் ஷாப்பிங்: https://sssmart.in`
    },
    {
      id: 'festival_wishes',
      title: '🎉 சிறப்பு மெகா சலுகைகள் (Special Mega Offers)',
      text: `வணக்கம் ${displayName}!\n\nSS Super Market சார்பாக மனமார்ந்த நல்வாழ்த்துகள்! 🎁\n\nஎங்கள் சூப்பர் மார்க்கெட்டில் சிறப்பு அதிரடி தள்ளுபடிகள் மற்றும் ரூ.99+ பில்களுக்கான உறுதி செய்யப்பட்ட பரிசுகள் காத்துள்ளன. இன்றே வாருங்கள்!\n\nஆன்லைனில் ஆர்டர் செய்ய: https://sssmart.in`
    },
    {
      id: 'points_credited',
      title: '💰 லாயல்டி பாயிண்ட்டுகள் தகவல் (Points Info)',
      text: `வணக்கம் ${displayName}!\n\nSS Super Market-ல் நீங்கள் வாங்கியதற்கு மனமார்ந்த நன்றி. உங்கள் பில்லுக்கான கேஷ்பேக் லாயல்டி பாயிண்ட்டுகள் உங்கள் கணக்கில் வெற்றிகரமாக வரவு வைக்கப்பட்டுள்ளன.\n\nஅடுத்த முறை ஷாப்பிங் செய்யும்போது இவற்றை ரொக்க தள்ளுபடியாக பயன்படுத்திக்கொள்ளலாம்!\n\nSS Super Market`
    },
    {
      id: 'napkins_ready',
      title: '🌸 இலவச சானிட்டரி நாப்கின் (Free Napkin Update)',
      text: `வணக்கம் ${displayName}!\n\nSS Super Market பெண்கள் நலத்திட்டத்தின் கீழ் நீங்கள் விண்ணப்பித்த இலவச சானிட்டரி நாப்கின் பேக் விநியோகத்திற்கு தயாராக உள்ளது. விரைவில் உங்கள் முகவரிக்கு வந்து சேரும்.\n\nநன்றி,\nSS Super Market`
    }
  ];

  const [message, setMessage] = useState(defaultTemplates[0].text);
  const [selectedTemplate, setSelectedTemplate] = useState('prize_claim');

  if (!isOpen) return null;

  const handleSelectTemplate = (tmpl: typeof defaultTemplates[0]) => {
    setSelectedTemplate(tmpl.id);
    setMessage(tmpl.text);
  };

  const handleSendWhatsApp = () => {
    if (!cleanPhone) return;
    const encoded = encodeURIComponent(message);
    const url = `https://wa.me/91${cleanPhone}?text=${encoded}`;
    window.open(url, '_blank');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl text-slate-900 border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-emerald-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Direct WhatsApp Message</h3>
              <p className="text-xs text-slate-500">
                To: <span className="font-semibold text-emerald-800">{displayName}</span> (+91 {cleanPhone})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Preset Templates */}
          <div>
            <label className="text-xs font-bold text-slate-700 mb-2 block">
              Quick Select Message Template:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {defaultTemplates.map((tmpl) => (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tmpl)}
                  className={`p-2.5 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${
                    selectedTemplate === tmpl.id
                      ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 font-bold shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="line-clamp-1">{tmpl.title}</span>
                    {selectedTemplate === tmpl.id && (
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Text Editor */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700">
                Message Body (You can edit or type anything):
              </label>
              <span className="text-[11px] text-slate-400 font-mono">
                {message.length} chars
              </span>
            </div>
            <textarea
              rows={7}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all resize-none leading-relaxed"
              placeholder="Type your WhatsApp message..."
            />
          </div>

          {/* Info Card */}
          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-2.5 text-xs text-slate-600">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
            <p>
              Clicking &quot;Send via WhatsApp&quot; will open WhatsApp with this text pre-typed and ready to send directly to <strong>+91 {cleanPhone}</strong>.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-300 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSendWhatsApp}
            disabled={!message.trim() || !cleanPhone}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send via WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
};
