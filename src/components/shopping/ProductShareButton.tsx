import React, { useState } from 'react';
import { ShopProduct, ProductVariant } from '../../types';
import { Share2, Check, MessageCircle, Copy } from 'lucide-react';

interface ProductShareButtonProps {
  product: ShopProduct;
  selectedVariant?: ProductVariant;
  compact?: boolean;
  className?: string;
}

export const ProductShareButton: React.FC<ProductShareButtonProps> = ({
  product,
  selectedVariant,
  compact = false,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);
  const [isOpenMenu, setIsOpenMenu] = useState(false);

  const variant = selectedVariant || product?.variants?.[0] || {
    id: 'default',
    label: product?.unit || '1 unit',
    price: (product as any)?.price || 0,
    mrp: (product as any)?.mrp || 0,
    inStock: true,
  };
  const currentUrl = typeof window !== 'undefined' ? window.location.origin : 'https://sssmart.in';

  // Construct message
  const shareText = `🛍️ *SS SUPER MARKET - மளிகை & பண்டிகை சலுகை!* 🛍️\n\n` +
    `📦 *${product.name}*\n` +
    `🏷️ *தமிழ் பெயர்:* ${product.tamilName}\n` +
    `🏢 *பிராண்ட்:* ${product.brand}\n` +
    `⚖️ *அளவு:* ${variant.label}\n` +
    `💰 *விலை (Price):* ₹${variant.price} (அசல் விலை MRP: ₹${variant.mrp})\n` +
    (variant.bulkPrice
      ? `🔥 *ஹோல்சேல் மொத்த சலுகை:* ${variant.bulkMinQty || 3}+ பாக்கெட் வாங்கினால் ₹${variant.bulkPrice}/pc மட்டுமே! (Bulk wholesale price)\n`
      : '') +
    (product.walletPoints
      ? `🪙 *SS Coin:* +${product.walletPoints} SS Coins கிடைக்கும்!\n`
      : '') +
    (product.barcode ? `📊 *பார்கோடு:* ${product.barcode}\n` : '') +
    `\n🛒 *இப்போதே ஆன்லைனில் ஆர்டர் செய்ய:* ${currentUrl}\n` +
    `⚡ இலவச 2 மணி நேர டெலிவரி!`;

  const handleWhatsAppShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const encoded = encodeURI(shareText);
    const waUrl = `https://api.whatsapp.com/send?text=${encoded}`;
    window.open(waUrl, '_blank');
    setIsOpenMenu(false);
  };

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      setIsOpenMenu(false);
    } catch {}
  };

  const handleNativeShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${product.name} - SS Super Market`,
          text: shareText,
          url: currentUrl,
        });
        setIsOpenMenu(false);
        return;
      } catch {}
    }
    // Fallback to WhatsApp
    handleWhatsAppShare(e);
  };

  if (compact) {
    return (
      <div className={`relative inline-block ${className}`}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpenMenu(!isOpenMenu);
          }}
          title="Share Product Deal"
          className="w-7 h-7 rounded-full bg-slate-100 hover:bg-fuchsia-50 text-slate-500 hover:text-[#E6007E] flex items-center justify-center transition-colors cursor-pointer"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <Share2 className="w-3.5 h-3.5" />
          )}
        </button>

        {isOpenMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 top-8 z-30 w-44 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 space-y-1 text-left text-xs animate-fadeIn"
          >
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 font-bold transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>Share on WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-700 hover:bg-slate-100 font-bold transition-colors cursor-pointer"
            >
              <Copy className="w-4 h-4 text-slate-500" />
              <span>{copied ? 'Copied Details!' : 'Copy Offer Details'}</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleWhatsAppShare}
        className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
      >
        <MessageCircle className="w-4 h-4" />
        <span>WhatsApp பகிரவும்</span>
      </button>

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
        title="Copy shareable details to clipboard"
      >
        {copied ? (
          <>
            <Check className="w-4 h-4 text-emerald-600" />
            <span className="text-emerald-700">நகலெடுக்கப்பட்டது!</span>
          </>
        ) : (
          <>
            <Copy className="w-4 h-4" />
            <span>Copy Link</span>
          </>
        )}
      </button>
    </div>
  );
};
