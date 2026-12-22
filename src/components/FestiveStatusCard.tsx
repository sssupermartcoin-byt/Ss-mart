import React, { useRef, useState, useEffect } from 'react';
import { RedeemedBill } from '../types';
import confetti from 'canvas-confetti';
import {
  Share2,
  Download,
  Copy,
  CheckCircle2,
  MessageCircle,
  Sparkles,
  ExternalLink,
  Phone,
  Image as ImageIcon,
  Zap,
  Check,
  Smartphone,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

interface FestiveStatusCardProps {
  redeemedBill: RedeemedBill;
  customerPhone?: string;
  storeWhatsApp?: string;
}

const STORE_WHATSAPP = '7299399199';
const PERMISSION_KEY = 'ss_whatsapp_story_permission';

export const FestiveStatusCard: React.FC<FestiveStatusCardProps> = ({
  redeemedBill,
  customerPhone,
  storeWhatsApp = STORE_WHATSAPP
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [textCopied, setTextCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSharingStory, setIsSharingStory] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<'story' | 'square'>('story');

  // Permission state for 1-click auto-sharing
  const [hasPermission, setHasPermission] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PERMISSION_KEY) === 'granted';
    } catch {
      return false;
    }
  });

  const phone = customerPhone || redeemedBill.customerPhone || '';
  const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
  const refCode = cleanPhone || redeemedBill.billNumber;
  const referralLink = `https://sssmart.in/?scratch=open&ref=${encodeURIComponent(refCode)}`;
  const voucherCode = `SS-${redeemedBill.billNumber}-${redeemedBill.prize.id.slice(0, 4).toUpperCase()}`;

  // Formatted festive WhatsApp status text post with prize info and referral link
  const statusPostText =
    `🎆✨ *SS SUPER MARKET - NEW YEAR OFFER மெகா ஸ்கிராட்ச் & வின்!* ✨🎆\n` +
    `🎁 *SS Super Market - New Year Scratch & Win* 🎁\n\n` +
    `🥳 நான் SS Super Market-ல் *${redeemedBill.prize.name}* வென்றுள்ளேன்! 🎁\n\n` +
    `🧾 *பில் எண்:* #${redeemedBill.billNumber}\n` +
    `💰 *பில் தொகை:* ₹${redeemedBill.billAmount.toFixed(2)}\n` +
    `🎟️ *வவுச்சர் டோக்கன்:* ${voucherCode}\n\n` +
    `🎁 *புத்தாண்டு மெகா ஆஃபர்:* ₹200+ பில்களுக்கு தங்கம் & உறுதி செய்யப்பட்ட பரிசுகள்!\n\n` +
    `👇 *என் ரெஃபரல் லிங்க் மூலம் உடனே ஸ்கிராட்ச் செய்து பரிசை வெல்லுங்கள்:* 👇\n` +
    `🔗 ${referralLink}\n\n` +
    `🏪 *SS Super Market* - சிறந்த தரம், சேமிக்கும் விலை!\n` +
    `🌐 *ஆன்லைன் ஷாப்பிங்:* https://sssmart.in\n` +
    `📞 *ஸ்டோர் வாட்ஸ்அப்:* ${storeWhatsApp}\n\n` +
    `நீங்களும் உங்கள் சூப்பர் மார்க்கெட் பில்லுக்கு உடனடி சிறப்பு பரிசு வெல்லுங்கள்! 🎁🥳`;

  // Draw crisp festive status poster onto canvas
  // Supports both 1080x1920 (9:16 WhatsApp Stories/Status) and 1080x1080 (1:1 Square)
  const drawPoster = (ratio: 'story' | 'square' = aspectRatio) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 1080;
    const h = ratio === 'story' ? 1920 : 1080;
    canvas.width = w;
    canvas.height = h;

    // Background Gradient: Rich Deep Temple Maroon to Royal Plum & Warm Saffron
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#2D060E');
    bgGrad.addColorStop(0.2, '#500724');
    bgGrad.addColorStop(0.5, '#831843');
    bgGrad.addColorStop(0.8, '#7C2D12');
    bgGrad.addColorStop(1, '#3B0716');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Decorative golden radial glow in center
    const glowY = ratio === 'story' ? 600 : 400;
    const radial = ctx.createRadialGradient(w / 2, glowY, 40, w / 2, glowY, ratio === 'story' ? 700 : 500);
    radial.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
    radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, w, h);

    // Outer double golden border
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 10;
    ctx.strokeRect(36, 36, w - 72, h - 72);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 12]);
    ctx.strokeRect(54, 54, w - 108, h - 108);
    ctx.setLineDash([]);

    // Corner New Year fireworks
    ctx.font = '44px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎆', 80, 80);
    ctx.fillText('🎆', w - 80, 80);
    ctx.fillText('🎆', 80, h - 80);
    ctx.fillText('🎆', w - 80, h - 80);

    // Top Sacred Pillaiyar Suzhi and Om
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 36px serif';
    ctx.fillText('உ', w / 2 - 280, 95);
    ctx.fillText('ௐ', w / 2 + 280, 95);

    // Header: Store Branding
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 38px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('SS SUPER MARKET', w / 2, 95);

    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('sssmart.in  •  வாட்ஸ்அப்: 72993 99199', w / 2, 138);

    // Festival Title Pill
    const pillY = ratio === 'story' ? 190 : 160;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.roundRect(100, pillY, w - 200, 90, 45);
    ctx.fill();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.fillText('🎁 SS SUPER MARKET SPECIAL OFFER 🎁', w / 2, pillY + 44);
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('SCRATCH & WIN SPECIAL MEGA REWARD', w / 2, pillY + 74);

    // Center Celebration Emblem
    const emblemY = ratio === 'story' ? 360 : 310;
    ctx.beginPath();
    ctx.arc(w / 2, emblemY, 56, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fill();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.font = '62px serif';
    ctx.fillText('🎁', w / 2, emblemY + 4);

    // Winner Ribbon / Heading
    const winY = ratio === 'story' ? 470 : 390;
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('🎉 SS SUPER MARKET-ல் நான் வென்ற சிறப்பு பரிசு! 🎉', w / 2, winY);

    // Prize Card Box (Center Golden Box)
    const boxX = 100;
    const boxY = ratio === 'story' ? 520 : 420;
    const boxW = w - 200;
    const boxH = ratio === 'story' ? 480 : 315;

    const boxGrad = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
    boxGrad.addColorStop(0, '#FFFBEB');
    boxGrad.addColorStop(1, '#FEF3C7');
    ctx.fillStyle = boxGrad;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 32);
    ctx.fill();

    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Prize Tag Pill
    ctx.fillStyle = '#BE123C';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 180, boxY + 24, 360, 42, 21);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText('OFFICIAL FESTIVE GIFT VOUCHER', w / 2, boxY + 50);

    // Prize Icon & Name
    const iconY = ratio === 'story' ? boxY + 140 : boxY + 110;
    ctx.font = ratio === 'story' ? '80px serif' : '60px serif';
    ctx.fillText('🎁', w / 2, iconY);

    const nameY = ratio === 'story' ? boxY + 220 : boxY + 170;
    ctx.fillStyle = '#831843';
    ctx.font = '900 44px "Plus Jakarta Sans", system-ui, sans-serif';
    const prizeName = redeemedBill.prize.name;
    if (prizeName.length > 26) {
      ctx.font = '900 36px "Plus Jakarta Sans", system-ui, sans-serif';
    }
    ctx.fillText(prizeName, w / 2, nameY);

    const descY = ratio === 'story' ? boxY + 280 : boxY + 215;
    ctx.fillStyle = '#4B5563';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(redeemedBill.prize.description || 'Special Festive Gift Voucher', w / 2, descY);

    // Voucher Token pill
    const tokenY = ratio === 'story' ? boxY + 360 : boxY + 255;
    ctx.fillStyle = '#701A75';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 240, tokenY, 480, 56, 28);
    ctx.fill();
    ctx.fillStyle = '#FDF4FF';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(`VOUCHER TOKEN: ${voucherCode}`, w / 2, tokenY + 35);

    // Bill Details Box
    const billBoxY = ratio === 'story' ? 1040 : 755;
    const billBoxH = ratio === 'story' ? 220 : 140;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.roundRect(100, billBoxY, boxW, billBoxH, 28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(
      `பில் எண்: #${redeemedBill.billNumber}  •  பில் தொகை: ₹${redeemedBill.billAmount.toFixed(2)}`,
      w / 2,
      billBoxY + (ratio === 'story' ? 60 : 45)
    );

    if (cleanPhone) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 24px monospace';
      ctx.fillText(
        `வாடிக்கையாளர் வாட்ஸ்அப்: +91 ${cleanPhone.slice(0, 2)}******${cleanPhone.slice(-2)}`,
        w / 2,
        billBoxY + (ratio === 'story' ? 115 : 82)
      );
    }

    ctx.fillStyle = '#FCE7F3';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(
      `வென்ற தேதி: ${new Date(redeemedBill.redeemedAt).toLocaleDateString()} ${new Date(
        redeemedBill.redeemedAt
      ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      w / 2,
      billBoxY + (ratio === 'story' ? 165 : 115)
    );

    // Story-only Extended Sections (if 9:16 WhatsApp Stories format)
    if (ratio === 'story') {
      // Store Benefits Box
      const promoY = 1300;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.roundRect(100, promoY, boxW, 160, 24);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 26px system-ui, sans-serif';
      ctx.fillText('🚚 அதிவிரைவு ஹோம் டெலிவரி வசதி உண்டு!', w / 2, promoY + 50);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText('🛒 ஆன்லைன் மளிகை ஷாப்பிங்: sssmart.in', w / 2, promoY + 95);

      ctx.fillStyle = '#A7F3D0';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('📲 WhatsApp ஆர்டர்கள்: 72993 99199', w / 2, promoY + 130);
    }

    // Footer Call to Action
    const footY = ratio === 'story' ? 1620 : 930;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('நீங்களும் பில் போட்டு உடனடி சிறப்பு பரிசு வெல்லுங்கள்! 🎁', w / 2, footY);

    ctx.fillStyle = '#FDE047';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText('SS SUPER MARKET  |  sssmart.in  |  72993 99199', w / 2, footY + 45);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('₹99+ மளிகைப் பில்களுக்கு உத்திரவாத பரிசுகள்! 🎁', w / 2, footY + 85);

    // Official Stamp in bottom right corner
    const stampY = ratio === 'story' ? 1780 : 1010;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.3)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 200, stampY, 400, 44, 22);
    ctx.fill();
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#34D399';
    ctx.font = '900 16px monospace';
    ctx.fillText('✓ 100% VERIFIED STORE VOUCHER', w / 2, stampY + 27);
  };

  useEffect(() => {
    drawPoster(aspectRatio);
  }, [redeemedBill, customerPhone, aspectRatio]);

  // Permission toggle handler
  const handleTogglePermission = (checked: boolean) => {
    setHasPermission(checked);
    try {
      localStorage.setItem(PERMISSION_KEY, checked ? 'granted' : 'revoked');
    } catch {
      // ignore
    }
  };

  // Convert canvas to File blob for sharing
  const getPosterFile = async (ratio: 'story' | 'square'): Promise<File | null> => {
    drawPoster(ratio);
    const canvas = canvasRef.current;
    if (!canvas) return null;

    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          resolve(null);
          return;
        }
        const file = new File(
          [blob],
          `SS_SuperMarket_Winner_Poster_${redeemedBill.billNumber}.png`,
          { type: 'image/png' }
        );
        resolve(file);
      }, 'image/png');
    });
  };

  // --------------------------------------------------------------------------
  // PRIMARY FEATURE: 1-CLICK POST TO WHATSAPP STORIES (WITH PERMISSION)
  // --------------------------------------------------------------------------
  const handleOneClickStoryPost = async () => {
    setIsSharingStory(true);
    setShareFeedback(null);

    // Remember permission
    handleTogglePermission(true);

    try {
      // Confetti celebration
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 }
      });

      const posterFile = await getPosterFile(aspectRatio);

      // Check if browser supports Web Share API with Files (Android Chrome, iOS Safari, etc.)
      const canShareFiles =
        typeof navigator !== 'undefined' &&
        !!navigator.share &&
        !!navigator.canShare &&
        posterFile &&
        navigator.canShare({ files: [posterFile] });

      if (canShareFiles && posterFile) {
        // Native mobile share with image file directly into WhatsApp Stories/Status!
        await navigator.share({
          title: 'SS Super Market Winner Poster',
          text: statusPostText,
          files: [posterFile]
        });
        setShareFeedback('✅ Poster successfully sent to WhatsApp!');
      } else {
        // Fallback for browsers/desktops without native file sharing:
        // 1. Auto-download the high-res poster image to user's gallery
        triggerDownload();

        // 2. Copy the formatted caption to clipboard
        navigator.clipboard?.writeText(statusPostText);
        setTextCopied(true);

        // 3. Directly launch WhatsApp
        const encoded = encodeURIComponent(statusPostText);
        const waUrl = `https://api.whatsapp.com/send?text=${encoded}`;
        window.open(waUrl, '_blank');

        setShareFeedback(
          '✅ Poster saved to gallery & WhatsApp opened! Tap "My Status" and pick the poster to post.'
        );
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        // Fallback download if share failed
        triggerDownload();
        const encoded = encodeURIComponent(statusPostText);
        window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
        setShareFeedback('✅ Poster downloaded to gallery! Opening WhatsApp Stories...');
      }
    } finally {
      setIsSharingStory(false);
    }
  };

  // Direct trigger download helper
  const triggerDownload = () => {
    drawPoster(aspectRatio);
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `SS_SuperMarket_Winning_Poster_${redeemedBill.billNumber}.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error('Download error:', e);
    }
  };

  // Download high-res PNG image manually
  const handleDownloadImage = () => {
    setIsDownloading(true);
    triggerDownload();
    setTimeout(() => setIsDownloading(false), 800);
  };

  // Copy status text
  const handleCopyText = () => {
    navigator.clipboard?.writeText(statusPostText);
    setTextCopied(true);
    setTimeout(() => setTextCopied(false), 2500);
  };

  // Send to customer's own WhatsApp chat
  const handleSendToOwnWhatsApp = () => {
    const encoded = encodeURIComponent(statusPostText);
    const targetPhone = cleanPhone ? `91${cleanPhone}` : '';
    const url = targetPhone
      ? `https://wa.me/${targetPhone}?text=${encoded}`
      : `https://api.whatsapp.com/send?text=${encoded}`;
    window.open(url, '_blank');
  };

  return (
    <div className="w-full bg-gradient-to-br from-amber-50 via-rose-50 to-fuchsia-50 rounded-3xl border-2 border-amber-300 p-5 sm:p-6 shadow-md text-left space-y-4">
      {/* ------------------------------------------------------------------ */}
      {/* 1-CLICK PERMISSION & POST HERO BANNER                              */}
      {/* ------------------------------------------------------------------ */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-lg border border-emerald-400 space-y-3 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-white text-emerald-800 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-xs">
                <Zap className="w-3 h-3 fill-emerald-700 text-emerald-700" />
                <span>1-Click Auto Post (ஒரே கிளிக்கில் போஸ்ட்)</span>
              </span>
              <span className="text-[11px] font-bold text-emerald-100 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-200" />
                <span>One-Click Permission Ready</span>
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
              Post Winning Poster to WhatsApp Stories / Status
            </h3>
            <p className="text-xs text-emerald-100 font-medium">
              நீங்கள் வென்ற அதிகாரப்பூர்வ போஸ்டரை ஒரே கிளிக்கில் உங்கள் வாட்ஸ்அப் ஸ்டேட்டஸில் போஸ்ட் செய்யலாம்!
            </p>
          </div>

          {/* 1-Click Permission Toggle Checkbox */}
          <label className="flex items-center gap-2 bg-emerald-800/60 hover:bg-emerald-800/80 px-3 py-2 rounded-xl border border-emerald-400/40 text-xs font-bold cursor-pointer transition-colors shrink-0">
            <input
              type="checkbox"
              checked={hasPermission}
              onChange={(e) => handleTogglePermission(e.target.checked)}
              className="w-4 h-4 text-emerald-500 rounded-sm focus:ring-0 cursor-pointer"
            />
            <span className="text-emerald-50">
              {hasPermission ? '✓ Auto-Share Permission Granted' : 'Allow 1-Click Auto Story Post'}
            </span>
          </label>
        </div>

        {/* PRIMARY 1-CLICK ACTION BUTTON */}
        <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={handleOneClickStoryPost}
            disabled={isSharingStory}
            className="flex-1 py-3.5 px-5 rounded-2xl bg-white hover:bg-amber-50 active:scale-[0.98] text-emerald-950 font-black text-sm sm:text-base shadow-lg shadow-emerald-950/20 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {isSharingStory ? (
              <>
                <span className="w-4 h-4 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin" />
                <span>Opening WhatsApp Stories...</span>
              </>
            ) : (
              <>
                <Smartphone className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>📲 Post Winning Poster to WhatsApp Stories (ஒரே கிளிக்கில் போஸ்ட் செய்க)</span>
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadImage}
            disabled={isDownloading}
            className="py-3 px-4 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{isDownloading ? 'Saving...' : 'Save to Gallery'}</span>
          </button>
        </div>

        {/* Feedback message banner */}
        {shareFeedback && (
          <div className="p-2.5 rounded-xl bg-emerald-900/80 border border-emerald-300 text-emerald-100 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{shareFeedback}</span>
          </div>
        )}
      </div>

      {/* Aspect Ratio Selector Tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-amber-200 pb-2">
        <span className="text-xs font-bold text-slate-700">Poster Format (அளவு):</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAspectRatio('story')}
            className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer ${
              aspectRatio === 'story'
                ? 'bg-fuchsia-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            📱 9:16 WhatsApp Story (முழு திரை)
          </button>
          <button
            type="button"
            onClick={() => setAspectRatio('square')}
            className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer ${
              aspectRatio === 'square'
                ? 'bg-fuchsia-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            ⏹️ 1:1 Square Post (சதுர அட்டை)
          </button>
        </div>
      </div>

      {/* Visual Status Poster Preview (Responsive Container) */}
      <div className="relative rounded-3xl overflow-hidden shadow-xl border-2 border-amber-400 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 text-white p-5 sm:p-6 text-center select-none max-w-md mx-auto">
        <span className="absolute top-3 left-3 text-xl animate-newyear-spark inline-block">
          🎆
        </span>
        <span className="absolute top-3 right-3 text-xl animate-newyear-float inline-block">
          🎉
        </span>

        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-3 text-amber-300 font-bold text-xs">
            <span>✨</span>
            <span className="tracking-widest uppercase text-[11px] font-black">SS SUPER MARKET • sssmart.in</span>
            <span>✨</span>
          </div>

          <div className="inline-block px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-500/20 via-rose-500/30 to-amber-500/20 border border-amber-300/80 my-1 shadow-xs">
            <p className="text-xs font-black text-amber-200">
              🎁 SS SUPER MARKET சிறப்பு ஆஃபர் 🎁
            </p>
          </div>

          {/* Center Celebration Emblem */}
          <div className="my-1 flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-300 to-yellow-600 p-0.5 shadow-md flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-[#380310] flex items-center justify-center text-2xl">
                🎁
              </div>
            </div>
          </div>

          <h4 className="text-sm sm:text-base font-black text-amber-200 tracking-tight">
            🎉 SS SUPER MARKET-ல் நான் வென்ற சிறப்பு பரிசு! 🎉
          </h4>
        </div>

        {/* Golden Prize Box inside Preview */}
        <div className="my-3 bg-gradient-to-b from-amber-50 to-amber-100 rounded-2xl border-2 border-amber-400 p-3.5 text-slate-900 shadow-md">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider mb-1">
            {redeemedBill.prize.tag || 'SPECIAL REWARD'}
          </span>
          <div className="text-3xl my-1 animate-bounce" style={{ animationDuration: '2s' }}>
            🎁
          </div>
          <h5 className="text-base font-black text-rose-950">{redeemedBill.prize.name}</h5>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
            {redeemedBill.prize.description}
          </p>
          <div className="mt-2 pt-2 border-t border-amber-200 flex items-center justify-between text-[11px] font-mono font-bold text-slate-700">
            <span>Bill: #{redeemedBill.billNumber}</span>
            <span>Amt: ₹{redeemedBill.billAmount.toFixed(2)}</span>
            <span className="text-fuchsia-700 font-bold">{voucherCode}</span>
          </div>
        </div>

        <p className="text-[11px] text-amber-200 font-bold">
          நீங்களும் பில் போட்டு அதிரடி மெகா பரிசு வெல்லுங்கள்! 🎁
        </p>
        <p className="text-[10px] text-white/80 mt-0.5">
          Store Support: 72993 99199 | Online Order: sssmart.in
        </p>
      </div>

      {/* Hidden high-res canvas used for PNG rendering */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Formatted Status Post Text Caption Box */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 text-xs text-slate-700 font-sans space-y-1.5 shadow-xs">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <span className="text-[11px] font-black text-slate-900 uppercase tracking-wider flex items-center gap-1">
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ready-Made WhatsApp Status Caption</span>
          </span>
          <button
            type="button"
            onClick={handleCopyText}
            className="text-[11px] font-bold text-fuchsia-600 hover:text-fuchsia-800 flex items-center gap-1 cursor-pointer"
          >
            <Copy className="w-3 h-3" />
            <span>{textCopied ? '✓ Copied!' : 'Copy Caption'}</span>
          </button>
        </div>
        <p className="whitespace-pre-line font-mono text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-800 select-all leading-relaxed">
          {statusPostText}
        </p>
      </div>

      {/* Action Buttons Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleSendToOwnWhatsApp}
          className="py-3 px-3 rounded-2xl bg-white hover:bg-emerald-50 text-emerald-800 border-2 border-emerald-500 font-black text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
        >
          <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Send to My WhatsApp Number</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadImage}
          className="py-3 px-3 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white font-black text-xs shadow-md shadow-fuchsia-200 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
        >
          <ImageIcon className="w-4 h-4 text-white shrink-0" />
          <span>Download High-Res Poster (PNG)</span>
        </button>
      </div>
    </div>
  );
};
