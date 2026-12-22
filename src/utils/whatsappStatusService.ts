import { RedeemedBill } from '../types';
import confetti from 'canvas-confetti';

const STORE_WHATSAPP = '7299399199';

export interface WhatsAppStatusShareResult {
  success: boolean;
  message: string;
  sharedVia: 'native_share' | 'download_and_link';
  file?: File;
  dataUrl?: string;
}

/**
 * Renders a festive 1080x1920 (9:16) vertical WhatsApp Story / Status image
 */
export function renderWhatsAppStatusImage(
  bill: RedeemedBill,
  customerPhone?: string
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const w = 1080;
  const h = 1920;
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const cleanPhone = (customerPhone || bill.customerPhone || '').replace(/[^0-9]/g, '').slice(-10);
  const voucherCode = `SS-${bill.billNumber}-${bill.prize.id.slice(0, 4).toUpperCase()}`;

  // Background Gradient: Rich Deep Magenta/Pink to Royal Plum & Warm Saffron
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#3A031F');
  bgGrad.addColorStop(0.2, '#700936');
  bgGrad.addColorStop(0.5, '#BE185D');
  bgGrad.addColorStop(0.8, '#831843');
  bgGrad.addColorStop(1, '#1E0210');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Decorative Golden Radial Glow
  const glowY = 620;
  const radial = ctx.createRadialGradient(w / 2, glowY, 40, w / 2, glowY, 700);
  radial.addColorStop(0, 'rgba(253, 224, 71, 0.4)');
  radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);

  // Outer Golden Double Border
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 12;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 12]);
  ctx.strokeRect(54, 54, w - 108, h - 108);
  ctx.setLineDash([]);

  // Corner New Year Fireworks
  ctx.font = '46px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🎆', 85, 85);
  ctx.fillText('🎆', w - 85, 85);
  ctx.fillText('🎆', 85, h - 85);
  ctx.fillText('🎆', w - 85, h - 85);

  // Top Sacred Pillaiyar Suzhi and Om
  ctx.fillStyle = '#FEF08A';
  ctx.font = 'bold 36px serif';
  ctx.fillText('உ', w / 2 - 280, 95);
  ctx.fillText('ௐ', w / 2 + 280, 95);

  // Header: Store Branding
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 42px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SS SUPER MARKET', w / 2, 95);

  ctx.fillStyle = '#FDE047';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('sssmart.in  •  வாட்ஸ்அப்: 72993 99199', w / 2, 140);

  // Festival Offer Ribbon Pill
  const pillY = 195;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.roundRect(100, pillY, w - 200, 95, 48);
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText('🎁 SS SUPER MARKET SPECIAL REWARD 🎁', w / 2, pillY + 44);
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('SCRATCH & WIN WINNER STATUS', w / 2, pillY + 74);

  // Celebration Emblem
  const emblemY = 370;
  ctx.beginPath();
  ctx.arc(w / 2, emblemY, 60, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.font = '64px serif';
  ctx.fillText('🏆', w / 2, emblemY + 4);

  // Winner Announcement Banner
  const winY = 480;
  ctx.fillStyle = '#FEF08A';
  ctx.font = '900 36px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('🎉 நான் SS SUPER MARKET-ல் பரிசு வென்றுள்ளேன்! 🎉', w / 2, winY);

  // Prize Card Center Box
  const boxX = 100;
  const boxY = 530;
  const boxW = w - 200;
  const boxH = 490;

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

  // Prize Emoji / Icon
  ctx.font = '96px serif';
  ctx.fillText('🎁', w / 2, boxY + 110);

  // Prize Name
  ctx.fillStyle = '#831843';
  ctx.font = '900 46px "Plus Jakarta Sans", system-ui, sans-serif';
  const prizeLines = ctx.measureText(bill.prize.name).width > boxW - 80
    ? [bill.prize.name.slice(0, 24), bill.prize.name.slice(24)]
    : [bill.prize.name];
  
  if (prizeLines.length === 1) {
    ctx.fillText(prizeLines[0], w / 2, boxY + 210);
  } else {
    ctx.fillText(prizeLines[0], w / 2, boxY + 190);
    ctx.fillText(prizeLines[1], w / 2, boxY + 240);
  }

  // Tamil Name / Subtitle
  if (bill.prize.tamilName) {
    ctx.fillStyle = '#B45309';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(bill.prize.tamilName, w / 2, boxY + 285);
  }

  // Voucher Code Badge inside Prize Card
  const codeY = boxY + 360;
  ctx.fillStyle = '#831843';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 240, codeY, 480, 75, 20);
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('VERIFIED VOUCHER CODE', w / 2, codeY + 28);
  ctx.fillStyle = '#FEF08A';
  ctx.font = '900 28px monospace';
  ctx.fillText(voucherCode, w / 2, codeY + 58);

  // Bill Details Box
  const billBoxY = 1060;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.roundRect(boxX, billBoxY, boxW, 200, 24);
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`🧾 பில் எண்: #${bill.billNumber}  •  தொகை: ₹${bill.billAmount.toFixed(2)}`, w / 2, billBoxY + 60);

  if (cleanPhone) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 24px monospace';
    ctx.fillText(`வாடிக்கையாளர் வாட்ஸ்அப்: +91 ${cleanPhone.slice(0, 2)}******${cleanPhone.slice(-2)}`, w / 2, billBoxY + 115);
  }

  ctx.fillStyle = '#FCE7F3';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`தேதி: ${new Date(bill.redeemedAt).toLocaleDateString()} • SS Super Market`, w / 2, billBoxY + 165);

  // Store Promo Callout
  const promoY = 1300;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.roundRect(boxX, promoY, boxW, 170, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('🚚 2 மணி நேர அதிவிரைவு ஹோம் டெலிவரி உண்டு!', w / 2, promoY + 50);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('🛒 ஆன்லைன் மளிகை ஷாப்பிங்: sssmart.in', w / 2, promoY + 98);
  ctx.fillStyle = '#A7F3D0';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('📲 WhatsApp ஆர்டர்கள்: 72993 99199', w / 2, promoY + 138);

  // Footer Call to Action
  const footY = 1620;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText('நீங்களும் பில் போட்டு உடனடி சிறப்பு பரிசு வெல்லுங்கள்! 🎁', w / 2, footY);

  ctx.fillStyle = '#FDE047';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('SS SUPER MARKET  |  sssmart.in  |  72993 99199', w / 2, footY + 45);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('₹99+ மளிகைப் பில்களுக்கு உத்திரவாத பரிசுகள்! 🎁', w / 2, footY + 85);

  // Verified Stamp
  const stampY = 1780;
  ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 200, stampY, 400, 48, 24);
  ctx.fill();
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#34D399';
  ctx.font = '900 17px monospace';
  ctx.fillText('✓ 100% VERIFIED STORE VOUCHER', w / 2, stampY + 28);

  return canvas;
}

export function getWinningStatusShareContent(
  bill: { billNumber: string; billAmount: number; prize: { name: string; id: string }; customerPhone?: string },
  customerPhone?: string
): { statusText: string; referralLink: string; voucherCode: string } {
  const voucherCode = `SS-${bill.billNumber}-${bill.prize.id.slice(0, 4).toUpperCase()}`;
  const cleanPhone = (customerPhone || bill.customerPhone || '').replace(/[^0-9]/g, '').slice(-10);
  const refCode = cleanPhone || bill.billNumber;
  const referralLink = `https://sssmart.in/?scratch=open&ref=${encodeURIComponent(refCode)}`;

  const statusText =
    `🎆✨ *SS SUPER MARKET - NEW YEAR OFFER மெகா ஸ்கிராட்ச் & வின்!* ✨🎆\n\n` +
    `🎉🥳 நான் SS Super Market-ல் *${bill.prize.name}* வென்றுள்ளேன்! 🎁\n\n` +
    `🧾 *பில் எண்:* #${bill.billNumber}\n` +
    `💰 *பில் தொகை:* ₹${bill.billAmount.toFixed(2)}\n` +
    `🎟️ *வவுச்சர் டோக்கன்:* ${voucherCode}\n\n` +
    `🎁 *புத்தாண்டு மெகா ஆஃபர்:* ₹200+ பில்களுக்கு தங்கம் & உறுதி செய்யப்பட்ட பரிசுகள்!\n\n` +
    `👇 *என் ரெஃபரல் லிங்க் மூலம் உடனே ஸ்கிராட்ச் செய்து பரிசை வெல்லுங்கள்:* 👇\n` +
    `🔗 ${referralLink}\n\n` +
    `🏪 *SS Super Market* - சிறந்த தரம், சேமிக்கும் விலை!\n` +
    `🌐 *ஆன்லைன் ஷாப்பிங்:* https://sssmart.in\n` +
    `📞 *வாட்ஸ்அப்:* ${STORE_WHATSAPP}\n\n` +
    `நீங்களும் உங்கள் சூப்பர் மார்க்கெட் பில்லில் உடனடி பரிசு வெல்லுங்கள்! 🎁🥳`;

  return { statusText, referralLink, voucherCode };
}

/**
 * Automates setting/sharing to WhatsApp Status:
 * 1) Fires celebratory confetti
 * 2) Creates PNG image from rendered canvas
 * 3) If navigator.share supports files, directly launches WhatsApp with "My Status"
 * 4) Fallback auto-downloads high-res poster and launches WhatsApp with formatted text
 */
export async function shareWinningCardToWhatsAppStatus(
  bill: RedeemedBill,
  customerPhone?: string
): Promise<WhatsAppStatusShareResult> {
  const canvas = renderWhatsAppStatusImage(bill, customerPhone);
  const dataUrl = canvas.toDataURL('image/png');
  const voucherCode = `SS-${bill.billNumber}-${bill.prize.id.slice(0, 4).toUpperCase()}`;

  const cleanPhone = (customerPhone || bill.customerPhone || '').replace(/[^0-9]/g, '').slice(-10);
  const refCode = cleanPhone || bill.billNumber;
  const referralLink = `https://sssmart.in/?scratch=open&ref=${encodeURIComponent(refCode)}`;

  const statusText =
    `🎆✨ *SS SUPER MARKET - NEW YEAR OFFER மெகா ஸ்கிராட்ச் & வின்!* ✨🎆\n\n` +
    `🎉🥳 நான் SS Super Market-ல் *${bill.prize.name}* வென்றுள்ளேன்! 🎁\n\n` +
    `🧾 *பில் எண்:* #${bill.billNumber}\n` +
    `💰 *பில் தொகை:* ₹${bill.billAmount.toFixed(2)}\n` +
    `🎟️ *வவுச்சர் டோக்கன்:* ${voucherCode}\n\n` +
    `🎁 *புத்தாண்டு மெகா ஆஃபர்:* ₹200+ பில்களுக்கு தங்கம் & உறுதி செய்யப்பட்ட பரிசுகள்!\n\n` +
    `👇 *என் ரெஃபரல் லிங்க் மூலம் உடனே ஸ்கிராட்ச் செய்து பரிசை வெல்லுங்கள்:* 👇\n` +
    `🔗 ${referralLink}\n\n` +
    `🏪 *SS Super Market* - சிறந்த தரம், சேமிக்கும் விலை!\n` +
    `🌐 *ஆன்லைன் ஷாப்பிங்:* https://sssmart.in\n` +
    `📞 *வாட்ஸ்அப்:* ${STORE_WHATSAPP}\n\n` +
    `நீங்களும் உங்கள் சூப்பர் மார்க்கெட் பில்லில் உடனடி பரிசு வெல்லுங்கள்! 🎁🥳`;

  // Confetti burst
  try {
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.6 }
    });
  } catch {}

  // Convert canvas to File blob
  const file: File | null = await new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(null);
        return;
      }
      resolve(
        new File([blob], `SS_SuperMarket_Winning_Status_${bill.billNumber}.png`, {
          type: 'image/png'
        })
      );
    }, 'image/png');
  });

  // Mobile Web Share API with image file
  const canShareFiles =
    typeof navigator !== 'undefined' &&
    !!navigator.share &&
    !!navigator.canShare &&
    file &&
    navigator.canShare({ files: [file] });

  if (canShareFiles && file) {
    try {
      await navigator.share({
        title: 'SS Super Market Winning Status',
        text: statusText,
        files: [file]
      });
      return {
        success: true,
        message: 'வாட்ஸ்அப் ஸ்டேட்டஸ் தயாராகிவிட்டது! WhatsApp-ல் "My Status" தேர்வு செய்யவும்.',
        sharedVia: 'native_share',
        file,
        dataUrl
      };
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        return {
          success: true,
          message: 'பகிர்வு ரத்து செய்யப்பட்டது.',
          sharedVia: 'native_share',
          file,
          dataUrl
        };
      }
    }
  }

  // Fallback: auto download image and open WhatsApp with caption
  try {
    const link = document.createElement('a');
    link.download = `SS_SuperMarket_Winning_Status_${bill.billNumber}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {}

  try {
    navigator.clipboard?.writeText(statusText);
  } catch {}

  const encoded = encodeURIComponent(statusText);
  const waUrl = `https://api.whatsapp.com/send?text=${encoded}`;
  window.open(waUrl, '_blank');

  return {
    success: true,
    message: 'வாட்ஸ்அப் ஸ்டேட்டஸ் போஸ்டர் டவுன்லோட் செய்யப்பட்டது! WhatsApp திறந்து "My Status" வைக்கவும்.',
    sharedVia: 'download_and_link',
    file: file || undefined,
    dataUrl
  };
}
