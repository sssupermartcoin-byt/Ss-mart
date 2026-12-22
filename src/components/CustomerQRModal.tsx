import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CustomerAccount } from '../types';
import { X, Download, Copy, Check, QrCode, User } from 'lucide-react';

interface CustomerQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerAccount;
}

export const CustomerQRModal: React.FC<CustomerQRModalProps> = ({
  isOpen,
  onClose,
  customer
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const memberCode = `SS-${(customer.whatsappNumber || '000000').slice(-6)}`;
  const qrPayload = `https://sssmart.in/member?phone=${encodeURIComponent(
    customer.whatsappNumber || ''
  )}&name=${encodeURIComponent(customer.name || 'Member')}&id=${memberCode}`;

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    QRCode.toDataURL(qrPayload, {
      width: 280,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [isOpen, qrPayload]);

  if (!isOpen) return null;

  const handleCopyMemberCode = () => {
    navigator.clipboard?.writeText(customer.whatsappNumber || memberCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `sssmart-member-${customer.whatsappNumber || 'qr'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden text-center relative">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-left">
            <QrCode className="w-5 h-5 text-[#E6007E] shrink-0" />
            <div>
              <h3 className="text-sm font-black text-slate-900 leading-tight">
                My Member QR Code
              </h3>
              <p className="text-[11px] text-slate-500">sssmart.in</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close QR Code"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Customer Identity */}
          <div className="flex items-center gap-3 text-left bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
            <div className="w-12 h-12 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center shrink-0 border border-slate-300">
              {customer.profilePhoto ? (
                <img
                  src={customer.profilePhoto}
                  alt={customer.name || 'Customer'}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <User className="w-6 h-6 text-slate-500" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-slate-900 truncate">
                {customer.name || 'SS Member'}
              </p>
              <p className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                +91 {customer.whatsappNumber}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[11px] font-mono font-bold text-[#E6007E] tabular-nums block">
                {(customer.points || 0).toLocaleString()} SS Coins
              </span>
              <span className="text-[10px] font-mono text-slate-500">{memberCode}</span>
            </div>
          </div>

          {/* QR Image */}
          <div className="mx-auto w-56 h-56 rounded-2xl bg-white border border-slate-200 p-3 flex items-center justify-center shadow-xs">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Member QR Code for ${customer.whatsappNumber}`}
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="text-xs text-slate-400 font-medium">Generating QR...</div>
            )}
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            கடை கவுண்டரில் இந்த QR கோடைக் காட்டி உங்கள் SS Coin மற்றும் சலுகைகளைப் பெறலாம்.
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopyMemberCode}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy Number'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadQR}
              disabled={!qrDataUrl}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#E6007E] hover:bg-[#c8006e] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Save QR</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
