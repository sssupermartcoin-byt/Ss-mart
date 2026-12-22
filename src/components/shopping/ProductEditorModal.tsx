import React, { useState, useRef } from 'react';
import {
  ShopProduct,
  ShopCategory,
  ProductVariant
} from '../../types';
import { SHOP_CATEGORIES } from '../../data/groceryProducts';
import { BarcodeDisplay } from './BarcodeDisplay';
import { BarcodeScannerModal } from '../common/BarcodeScannerModal';
import { generateTamilProductName } from '../../utils/tamilTranslator';
import { compressImageFile } from '../../utils/imageCompressor';
import {
  X,
  Check,
  Camera,
  Barcode,
  Sparkles,
  Trash2,
  Trash2 as Trash,
  PlusCircle,
  Image as ImageIcon,
  Upload,
  Lock,
  Video,
  ShieldCheck,
  Hash,
  Palette,
  Ruler,
  Award,
  Clock,
  ExternalLink,
  IndianRupee,
  Calendar,
  Tag,
  RefreshCw
} from 'lucide-react';

export interface ProductEditorModalProps {
  product: ShopProduct | null;
  onClose: () => void;
  onSave: (prod: Omit<ShopProduct, 'id'>) => void;
}

export const ProductEditorModal: React.FC<ProductEditorModalProps> = ({
  product,
  onClose,
  onSave
}) => {
  // 1. Title & Categorization
  const [name, setName] = useState(product?.name || '');
  const [tamilName, setTamilName] = useState(product?.tamilName || '');
  const [isTamilManuallyEdited, setIsTamilManuallyEdited] = useState(Boolean(product?.tamilName));

  const handleEnglishTitleChange = (val: string) => {
    setName(val);
    if (!isTamilManuallyEdited || !tamilName.trim()) {
      setTamilName(generateTamilProductName(val));
    }
  };

  const handleRegenerateTamilTitle = () => {
    if (name.trim()) {
      setTamilName(generateTamilProductName(name));
      setIsTamilManuallyEdited(false);
    }
  };

  const [category, setCategory] = useState<ShopCategory>(product?.category || 'grocery_staples');
  const [brand, setBrand] = useState(product?.brand || 'SS Super Market');
  const [unit, setUnit] = useState(product?.unit || 'Pack');
  const [imageEmoji, setImageEmoji] = useState(product?.imageEmoji || '🛒');

  // 2. Pricing & Costing
  const [mrp, setMrp] = useState<number | ''>(product?.mrp ?? product?.variants?.[0]?.mrp ?? 120);
  const [price, setPrice] = useState<number | ''>(product?.price ?? product?.variants?.[0]?.price ?? 99);
  const [purchasePrice, setPurchasePrice] = useState<number | ''>(
    product?.purchasePrice ?? product?.variants?.[0]?.purchasePrice ?? ''
  );
  const [bulkMinQty, setBulkMinQty] = useState<number>(
    product?.bulkMinQty ?? product?.variants?.[0]?.bulkMinQty ?? 3
  );
  const [bulkPrice, setBulkPrice] = useState<number | ''>(
    product?.bulkPrice ?? product?.variants?.[0]?.bulkPrice ?? ''
  );

  // 3. Warranty, Codes & Media
  const [warranty, setWarranty] = useState(product?.warranty || '100% Quality Assurance / 7-Day Replacement');
  const [barcode, setBarcode] = useState(product?.barcode || '');
  const [sku, setSku] = useState(product?.sku || '');
  const [videoUrl, setVideoUrl] = useState(product?.videoUrl || '');
  const [imageUrl, setImageUrl] = useState(product?.imageUrl || '');
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  // 4. Descriptions
  const [description, setDescription] = useState(product?.description || '');
  const [tamilDescription, setTamilDescription] = useState(product?.tamilDescription || '');

  // 5. Promotional & Inventory Extras
  const [badge, setBadge] = useState(product?.badge || '');
  const [isFestivalSpecial, setIsFestivalSpecial] = useState(product?.isFestivalSpecial || false);
  const [walletPoints, setWalletPoints] = useState<number>(product?.walletPoints ?? 10);
  const [batchNumber, setBatchNumber] = useState(product?.batchNumber || '');
  const [expiryDate, setExpiryDate] = useState(product?.expiryDate || '');
  const [hasFlashSale, setHasFlashSale] = useState(product?.hasFlashSale || false);
  const [flashSaleEndsAt, setFlashSaleEndsAt] = useState(
    product?.flashSaleEndsAt
      ? new Date(product.flashSaleEndsAt).toISOString().slice(0, 16)
      : ''
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 6. Variants Manager: (Size) and (Color)
  const [variants, setVariants] = useState<ProductVariant[]>(() => {
    if (product?.variants && product.variants.length > 0) {
      return product.variants.map((v) => ({
        ...v,
        size: v.size || (v.label.includes('•') ? v.label.split('•')[0].trim() : v.label),
        color: v.color || (v.label.includes('•') ? v.label.split('•')[1]?.trim() : ''),
        purchasePrice: v.purchasePrice ?? product?.purchasePrice
      }));
    }
    return [
      {
        id: `var-${Date.now()}-1`,
        label: '1 kg • Natural',
        size: '1 kg',
        color: 'Natural',
        price: 99,
        mrp: 120,
        purchasePrice: 75,
        bulkMinQty: 3,
        bulkPrice: 85,
        inStock: true
      }
    ];
  });

  // Auto-generate helper functions
  const handleGenerateBarcode = () => {
    const randDigits = Math.floor(100000000 + Math.random() * 900000000).toString();
    setBarcode(`890${randDigits}`);
  };

  const handleGenerateSku = () => {
    const prefix = (category || 'PROD').slice(0, 4).toUpperCase();
    const randCode = Math.floor(1000 + Math.random() * 9000);
    setSku(`SS-${prefix}-${randCode}`);
  };

  const handleGenerateBatch = () => {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randCode = Math.floor(10 + Math.random() * 90);
    setBatchNumber(`SS-BAT-${today}-${randCode}`);
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    compressImageFile(file, 1200, 0.8)
      .then((res) => {
        setImageUrl(res.dataUrl);
      })
      .catch(() => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (ev.target?.result) {
            setImageUrl(ev.target.result as string);
          }
        };
        reader.readAsDataURL(file);
      });
  };

  // Variants management
  const handleAddVariant = (customSize?: string, customColor?: string) => {
    const sizeVal = customSize || '500 g';
    const colorVal = customColor || 'Natural';
    const labelVal = `${sizeVal}${colorVal ? ` • ${colorVal}` : ''}`;
    const baseP = typeof price === 'number' ? price : 99;
    const baseM = typeof mrp === 'number' ? mrp : 120;
    const baseCost = typeof purchasePrice === 'number' ? purchasePrice : 75;

    setVariants((prev) => [
      ...prev,
      {
        id: `var-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        label: labelVal,
        size: sizeVal,
        color: colorVal,
        price: baseP,
        mrp: baseM,
        purchasePrice: baseCost,
        bulkMinQty: bulkMinQty || 3,
        bulkPrice: typeof bulkPrice === 'number' ? bulkPrice : undefined,
        inStock: true
      }
    ]);
  };

  const handleUpdateVariant = (idx: number, updates: Partial<ProductVariant>) => {
    setVariants((prev) => {
      const next = [...prev];
      const existing = next[idx];
      const updated = { ...existing, ...updates };

      // Keep label synced if size or color changed
      if (updates.size !== undefined || updates.color !== undefined) {
        const s = updates.size !== undefined ? updates.size : existing.size;
        const c = updates.color !== undefined ? updates.color : existing.color;
        updated.label = `${s || ''}${c ? ` • ${c}` : ''}`.trim() || 'Standard';
      }

      next[idx] = updated;
      return next;
    });
  };

  const handleRemoveVariant = (idx: number) => {
    if (variants.length <= 1) {
      alert('Product must have at least 1 size/color variant');
      return;
    }
    setVariants(variants.filter((_, i) => i !== idx));
  };

  // Live profit calculation for Admin
  const numPrice = typeof price === 'number' ? price : 0;
  const numCost = typeof purchasePrice === 'number' ? purchasePrice : 0;
  const grossProfit = numCost > 0 && numPrice > 0 ? numPrice - numCost : null;
  const profitMarginPercent = grossProfit && numCost > 0 ? Math.round((grossProfit / numCost) * 100) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Please enter Product Title (English)');
      return;
    }
    if (!tamilName.trim()) {
      alert('Please enter Tamil Name (தமிழ் பெயர்)');
      return;
    }

    const finalPrice = typeof price === 'number' ? price : (variants[0]?.price || 0);
    const finalMrp = typeof mrp === 'number' ? mrp : (variants[0]?.mrp || finalPrice);
    const finalPurchasePrice = typeof purchasePrice === 'number' ? purchasePrice : undefined;
    const finalBulkMin = typeof bulkMinQty === 'number' ? bulkMinQty : 3;
    const finalBulkPrice = typeof bulkPrice === 'number' ? bulkPrice : undefined;

    // Ensure variants have size/color and default prices
    const cleanedVariants: ProductVariant[] = variants.map((v) => ({
      ...v,
      label: v.label || `${v.size || ''} ${v.color || ''}`.trim() || 'Standard',
      price: v.price || finalPrice,
      mrp: v.mrp || finalMrp,
      purchasePrice: v.purchasePrice ?? finalPurchasePrice,
      bulkMinQty: v.bulkMinQty || finalBulkMin,
      bulkPrice: v.bulkPrice ?? finalBulkPrice
    }));

    onSave({
      name: name.trim(),
      tamilName: tamilName.trim(),
      category,
      brand: brand.trim() || 'SS Super Market',
      unit: unit.trim() || 'Pack',
      imageEmoji: '🛒',
      icon: 'Package',
      badge: badge.trim() || undefined,
      isFestivalSpecial,
      description: description.trim() || name.trim(),
      tamilDescription: tamilDescription.trim() || tamilName.trim(),
      rating: product?.rating || 4.8,
      reviewCount: product?.reviewCount || 12,
      tags: product?.tags || [category],
      imageUrl: imageUrl.trim() || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80',
      mrp: finalMrp,
      price: finalPrice,
      purchasePrice: finalPurchasePrice,
      bulkMinQty: finalBulkMin,
      bulkPrice: finalBulkPrice,
      warranty: warranty.trim() || undefined,
      barcode: barcode.trim() || undefined,
      sku: sku.trim() || undefined,
      videoUrl: videoUrl.trim() || undefined,
      walletPoints: Number(walletPoints) || 0,
      batchNumber: batchNumber.trim() || undefined,
      expiryDate: expiryDate.trim() || undefined,
      hasFlashSale,
      flashSaleEndsAt: hasFlashSale && flashSaleEndsAt ? new Date(flashSaleEndsAt).toISOString() : undefined,
      variants: cleanedVariants
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-8 shadow-2xl border border-slate-200 relative animate-fadeIn my-auto text-left">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              SS Mart Inventory • Catalog Master
            </span>
            <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200 flex items-center gap-1">
              <Lock className="w-2.5 h-2.5" />
              <span>Confidential Purchase Price Protected</span>
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900">
            {product ? 'Edit Product Details (பொருள் திருத்துதல்)' : 'Add New Product (புதிய பொருள் சேர்த்தல்)'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            தயாரிப்பு படம், தலைப்பு, MRP, சில்லறை & மொத்த விற்பனை விலை, ரகசிய கொள்முதல் விலை, உத்தரவாதம், பார்கோடு, SKU, வீடியோ & வேரியண்ட்கள் உள்ளிடவும்.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 text-xs">
          {/* SECTION 1: Product Title & Codes */}
          <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-emerald-600" />
                <span>1. Title, SKU & Barcode (தலைப்பு, குறியீடு & பார்கோடு)</span>
              </span>
              <span className="text-[10px] text-slate-400 font-bold">* Required fields</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Product Title (English) */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center justify-between">
                  <span>Product Title (English) *</span>
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/80 flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5 text-amber-600 animate-pulse" />
                    <span>Auto-Generates Tamil</span>
                  </span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleEnglishTitleChange(e.target.value)}
                  placeholder="e.g. Royal Organic Ponni Boiled Rice"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-bold focus:outline-hidden focus:border-emerald-600 bg-white"
                />
              </div>

              {/* Product Title (Tamil) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 flex items-center gap-1.5">
                    <span>Tamil Title (தமிழ் பெயர்) *</span>
                    {tamilName && (
                      <span className="text-[9px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                        தானியங்கி (Auto)
                      </span>
                    )}
                  </label>
                  <button
                    type="button"
                    onClick={handleRegenerateTamilTitle}
                    className="text-[10px] text-emerald-700 hover:text-emerald-800 font-bold hover:underline cursor-pointer flex items-center gap-1"
                    title="Click to regenerate Tamil title from English"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    <span>தானியங்கி தமிழ் (Regenerate)</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={tamilName}
                  onChange={(e) => {
                    setIsTamilManuallyEdited(true);
                    setTamilName(e.target.value);
                  }}
                  placeholder="எ.கா. பொன்னி புழுங்கல் அரிசி (முதல் தரம்)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-bold focus:outline-hidden focus:border-emerald-600 bg-emerald-50/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* SKU: Stock Keeping Unit */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <Hash className="w-3.5 h-3.5 text-indigo-600" />
                    <span>SKU (Stock Keeping Unit):</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateSku}
                    className="text-[10px] text-indigo-700 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>⚡ Auto-Generate SKU</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g. SS-GROC-RICE-01"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 font-mono font-bold uppercase bg-white focus:outline-hidden focus:border-indigo-600"
                />
              </div>

              {/* Bar Code */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <Barcode className="w-3.5 h-3.5 text-slate-700" />
                    <span>Bar Code (EAN-13 / UPC):</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsScannerOpen(true)}
                      className="text-[10px] text-blue-700 font-bold hover:underline flex items-center gap-0.5 bg-blue-50 px-2 py-0.5 rounded cursor-pointer"
                    >
                      <Camera className="w-2.5 h-2.5" />
                      <span>Scan Camera</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleGenerateBarcode}
                      className="text-[10px] text-emerald-700 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
                    >
                      <span>⚡ Auto-Generate</span>
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="e.g. 8901234567890"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 font-mono font-bold bg-white focus:outline-hidden focus:border-emerald-600"
                />
                {barcode && (
                  <div className="pt-1">
                    <BarcodeDisplay code={barcode} compact />
                  </div>
                )}
              </div>
            </div>

            {/* Category, Brand, Unit, Emoji */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ShopCategory)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-slate-900 font-bold bg-white"
                >
                  {SHOP_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Brand</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. SS Brand"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 font-bold bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Unit Type</label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="kg / Pack / Piece"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 font-bold bg-white"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: Product Image & Video Link */}
          <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-blue-600" />
                <span>2. Image & Product Video Link (படம் & வீடியோ இணைப்பு)</span>
              </span>
              <span className="text-[10px] text-slate-500 font-medium">High-Res product photos</span>
            </div>

            <div className="flex flex-col sm:flex-row items-start gap-4">
              {/* Image Preview Box */}
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex flex-col items-center justify-center overflow-hidden shrink-0 relative group shadow-sm">
                {imageUrl ? (
                  <>
                    <img
                      src={imageUrl}
                      alt="Product preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="absolute inset-0 bg-black/60 text-white opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity text-[10px] font-bold cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 mb-1 text-rose-400" />
                      <span>Remove Image</span>
                    </button>
                  </>
                ) : (
                  <div className="text-center p-2 text-slate-400 flex flex-col items-center justify-center">
                    <ImageIcon className="w-8 h-8 sm:w-10 sm:h-10 mb-1 text-slate-300" />
                    <span className="text-[9px] font-bold">No Image</span>
                  </div>
                )}
              </div>

              {/* Upload Image & Video URL Inputs */}
              <div className="flex-1 w-full space-y-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Product Image (தயாரிப்பு படம்):
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Upload className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Upload Image (சாதனத்திலிருந்து படம் பதிவேற்று)</span>
                    </button>
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors cursor-pointer"
                      >
                        Clear Image
                      </button>
                    )}
                  </div>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Or enter Image URL: https://images.unsplash.com/... or CDN link"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-hidden focus:border-blue-600"
                  />
                </div>

                {/* Product video link (option) */}
                <div className="space-y-1 pt-1 border-t border-slate-200/60">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700 flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-purple-600" />
                      <span>Product Video Link (Option) (தயாரிப்பு வீடியோ இணைப்பு):</span>
                    </label>
                    {videoUrl && (
                      <a
                        href={videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] text-purple-700 font-bold hover:underline flex items-center gap-0.5"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>▶️ Test Video Link</span>
                      </a>
                    )}
                  </div>
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="e.g. YouTube Video, Instagram Reel, or MP4 link: https://youtube.com/watch?v=..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-hidden focus:border-purple-600"
                  />
                  <p className="text-[10px] text-slate-500">
                    வாடிக்கையாளர்கள் பொருள் விவர பக்கத்தில் பார்க்க உதவும் டெமோ வீடியோ இணைப்பு (YouTube/Reels).
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: Pricing, Confidential Purchase Price & Bulk Deals */}
          <div className="p-4 sm:p-5 bg-gradient-to-br from-emerald-50/50 via-slate-50 to-amber-50/40 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4 text-emerald-700" />
                <span>3. Pricing, Secret Purchase Cost & Bulk Deals (விலை & கொள்முதல்)</span>
              </span>
              <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                🔒 Purchase Price is 100% Hidden from Customers
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Selling Price */}
              <div className="space-y-1 bg-white p-3 rounded-xl border border-slate-200">
                <label className="font-bold text-slate-800 flex items-center justify-between">
                  <span>Price (விற்பனை விலை) *</span>
                  <span className="text-[10px] text-emerald-700 font-black">Customer Rate</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    required
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value ? Number(e.target.value) : '')}
                    placeholder="99"
                    className="w-full pl-7 pr-3 py-2 rounded-lg border border-slate-200 text-slate-900 font-black text-sm focus:outline-hidden focus:border-emerald-600"
                  />
                </div>
                <p className="text-[10px] text-slate-500">Single piece selling price</p>
              </div>

              {/* MRP */}
              <div className="space-y-1 bg-white p-3 rounded-xl border border-slate-200">
                <label className="font-bold text-slate-800 flex items-center justify-between">
                  <span>Mrp (அதிகபட்ச சில்லறை விலை) *</span>
                  <span className="text-[10px] text-slate-400 font-semibold">Printed Price</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    required
                    min={0}
                    value={mrp}
                    onChange={(e) => setMrp(e.target.value ? Number(e.target.value) : '')}
                    placeholder="120"
                    className="w-full pl-7 pr-3 py-2 rounded-lg border border-slate-200 text-slate-700 font-bold text-sm focus:outline-hidden focus:border-slate-400"
                  />
                </div>
                {typeof mrp === 'number' && typeof price === 'number' && mrp > price && (
                  <p className="text-[10px] text-rose-600 font-bold">
                    {Math.round(((mrp - price) / mrp) * 100)}% Discount to customer
                  </p>
                )}
              </div>

              {/* Purchase price (hide from customer) */}
              <div className="space-y-1 bg-purple-50/70 p-3 rounded-xl border border-purple-200">
                <label className="font-black text-purple-950 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Lock className="w-3 h-3 text-purple-700" />
                    <span>Purchase Price:</span>
                  </span>
                  <span className="text-[9px] font-black uppercase text-purple-700 bg-purple-200/80 px-1.5 py-0.5 rounded">
                    Hide from Customer
                  </span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 font-bold text-purple-600">₹</span>
                  <input
                    type="number"
                    min={0}
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 75"
                    className="w-full pl-7 pr-3 py-2 rounded-lg border border-purple-300 text-purple-950 font-black text-sm bg-white focus:outline-hidden focus:border-purple-600"
                  />
                </div>
                {grossProfit !== null && (
                  <div className="text-[10px] text-purple-900 font-bold flex items-center justify-between pt-0.5">
                    <span>Profit: ₹{grossProfit}/pc</span>
                    {profitMarginPercent !== null && <span>({profitMarginPercent}% margin)</span>}
                  </div>
                )}
              </div>
            </div>

            {/* Bulk Minimum Qty & Bulk Price */}
            <div className="p-3.5 bg-amber-50/80 rounded-xl border border-amber-200 space-y-2">
              <span className="text-[11px] font-black text-amber-950 uppercase tracking-wide flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-600" />
                <span>Bulk / Wholesale Pricing Offer (மொத்த கொள்முதல் சலுகை)</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-amber-900">Bulk Minimum Qty (குறைந்தபட்ச அளவு):</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={2}
                      value={bulkMinQty}
                      onChange={(e) => setBulkMinQty(Number(e.target.value) || 3)}
                      placeholder="3"
                      className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white font-bold text-xs"
                    />
                    <span className="text-xs text-amber-800 font-bold whitespace-nowrap">pcs or units</span>
                  </div>
                  <p className="text-[10px] text-amber-800/80">Minimum items needed to unlock wholesale price</p>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-amber-900">Bulk Price (மொத்த விலை ₹ / pc):</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 font-bold text-amber-600">₹</span>
                    <input
                      type="number"
                      min={0}
                      value={bulkPrice}
                      onChange={(e) => setBulkPrice(e.target.value ? Number(e.target.value) : '')}
                      placeholder="e.g. 85"
                      className="w-full pl-7 pr-3 py-2 rounded-lg border border-amber-300 bg-white font-black text-amber-950 text-xs"
                    />
                  </div>
                  {typeof price === 'number' && typeof bulkPrice === 'number' && price > bulkPrice && (
                    <p className="text-[10px] text-emerald-700 font-bold">
                      Customer saves ₹{price - bulkPrice} per piece on bulk orders!
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 4: Warranty & Descriptions */}
          <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>4. Warranty & Descriptions (உத்தரவாதம் & விளக்கம்)</span>
              </span>
            </div>

            {/* Warranty */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Warranty / Guarantee (உத்தரவாதம்):</span>
                </label>
                <span className="text-[10px] text-slate-400 font-medium">Visible to customer</span>
              </div>
              <input
                type="text"
                value={warranty}
                onChange={(e) => setWarranty(e.target.value)}
                placeholder="e.g. 1 Year SS Warranty / 6 Months Replacement / 100% Quality Assurance"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold text-xs focus:outline-hidden focus:border-blue-600"
              />

              {/* Quick Warranty Presets */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold text-slate-400">Quick Presets:</span>
                {[
                  '1 Year Warranty',
                  '6 Months Replacement',
                  'No Warranty',
                  '7 Days Fresh Guarantee',
                  '100% Pure & Guaranteed'
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWarranty(preset)}
                    className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-[10px] font-bold text-slate-600 transition-colors cursor-pointer"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Descriptions (English & Tamil) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Descriptions (English)</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detailed product descriptions, ingredients, features, usage instructions..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs focus:outline-hidden focus:border-emerald-600"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Descriptions (தமிழ் விளக்கம்)</label>
                <textarea
                  rows={3}
                  value={tamilDescription}
                  onChange={(e) => setTamilDescription(e.target.value)}
                  placeholder="பொருளின் பயன்பாடு, சிறப்பம்சங்கள், நன்மைகள் மற்றும் சமையல் குறிப்புகள்..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs focus:outline-hidden focus:border-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* SECTION 5: Varient: (Size) and (Color) */}
          <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2 flex-wrap gap-2">
              <div>
                <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-rose-600" />
                  <Ruler className="w-4 h-4 text-indigo-600" />
                  <span>5. Varient: (Size) (Color) (அளவு & நிறம் வேரியண்ட்கள்)</span>
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  ஒவ்வொரு வேரியண்டுக்கும் அளவு (Size), நிறம் (Color), விலை (Price), மற்றும் ரகசிய கொள்முதல் விலை (Purchase Cost) அமைக்கவும்.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleAddVariant()}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-xs flex items-center gap-1"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ Add Variant (அளவு/நிறம் சேர்க்க)</span>
              </button>
            </div>

            {/* Quick Size & Color Preset Buttons */}
            <div className="p-2.5 bg-white rounded-xl border border-slate-200 flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="font-bold text-slate-500">Quick Add Sizes:</span>
              {['250 g', '500 g', '1 kg', '2 kg', '5 kg', '1 L', 'Pack of 2', 'Pack of 3'].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => handleAddVariant(sz, 'Natural')}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 font-bold transition-colors cursor-pointer"
                >
                  + {sz}
                </button>
              ))}
            </div>

            {/* Variant Rows List */}
            <div className="space-y-3">
              {variants.map((v, idx) => {
                const varCost = v.purchasePrice ?? (typeof purchasePrice === 'number' ? purchasePrice : undefined);
                const varProfit = varCost !== undefined ? v.price - varCost : undefined;

                return (
                  <div
                    key={v.id}
                    className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2.5"
                  >
                    <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="font-black text-slate-900 text-xs">
                          {v.label || `Variant #${idx + 1}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* In Stock toggle */}
                        <label className="flex items-center gap-1 text-[11px] font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={v.inStock}
                            onChange={(e) => handleUpdateVariant(idx, { inStock: e.target.checked })}
                            className="w-3.5 h-3.5 text-emerald-600 rounded"
                          />
                          <span>In Stock</span>
                        </label>

                        {/* Remove Variant */}
                        <button
                          type="button"
                          onClick={() => handleRemoveVariant(idx)}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 cursor-pointer transition-colors"
                          title="Remove variant"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                      {/* Size */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-600 flex items-center gap-0.5">
                          <Ruler className="w-2.5 h-2.5 text-indigo-600" />
                          <span>Size (அளவு):</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. 1 kg / XL"
                          value={v.size || ''}
                          onChange={(e) => handleUpdateVariant(idx, { size: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-xs bg-slate-50"
                        />
                      </div>

                      {/* Color */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-600 flex items-center gap-0.5">
                          <Palette className="w-2.5 h-2.5 text-rose-600" />
                          <span>Color (நிறம்):</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Natural / Red"
                          value={v.color || ''}
                          onChange={(e) => handleUpdateVariant(idx, { color: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-xs bg-slate-50"
                        />
                      </div>

                      {/* Price (Selling Price) */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-emerald-800">
                          Price (விற்பனை ₹):
                        </label>
                        <input
                          type="number"
                          required
                          min={0}
                          placeholder="Price"
                          value={v.price}
                          onChange={(e) => handleUpdateVariant(idx, { price: Number(e.target.value) || 0 })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-black text-emerald-700 text-xs bg-slate-50"
                        />
                      </div>

                      {/* MRP */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500">
                          MRP (அதிகபட்ச ₹):
                        </label>
                        <input
                          type="number"
                          required
                          min={0}
                          placeholder="MRP"
                          value={v.mrp}
                          onChange={(e) => handleUpdateVariant(idx, { mrp: Number(e.target.value) || 0 })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-slate-500 text-xs bg-slate-50"
                        />
                      </div>

                      {/* Purchase Price (Hidden from Customer) */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-purple-900 flex items-center gap-0.5">
                          <Lock className="w-2.5 h-2.5 text-purple-600" />
                          <span>Cost (Hidden ₹):</span>
                        </label>
                        <input
                          type="number"
                          min={0}
                          placeholder="Cost ₹"
                          value={v.purchasePrice ?? ''}
                          onChange={(e) =>
                            handleUpdateVariant(idx, {
                              purchasePrice: e.target.value ? Number(e.target.value) : undefined
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-purple-200 font-black text-purple-900 text-xs bg-purple-50/50"
                        />
                      </div>

                      {/* Variant Bulk Rate */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-amber-900">
                          Bulk Rate ₹:
                        </label>
                        <input
                          type="number"
                          min={0}
                          placeholder="e.g. 85"
                          value={v.bulkPrice ?? ''}
                          onChange={(e) =>
                            handleUpdateVariant(idx, {
                              bulkPrice: e.target.value ? Number(e.target.value) : undefined
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-amber-200 font-black text-amber-950 text-xs bg-amber-50/40"
                        />
                      </div>
                    </div>

                    {/* Variant Summary bar */}
                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <span>Bulk Min: {v.bulkMinQty || bulkMinQty || 3} pcs</span>
                        {varProfit !== undefined && (
                          <span className="font-bold text-purple-700">
                            Profit: +₹{varProfit} / pc
                          </span>
                        )}
                      </div>
                      {v.bulkPrice && v.price > v.bulkPrice && (
                        <span className="font-bold text-emerald-700">
                          Bulk Saves ₹{v.price - v.bulkPrice} / pc
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION 6: Promotional Badges & Inventory Extras (Optional) */}
          <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
            <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>6. Promo Badges, Rewards & Expiry (கூடுதல் தகவல்கள்)</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Promo Badge */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Promo Badge (Optional)</label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="e.g. BESTSELLER, 40% OFF"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold"
                />
              </div>

              {/* Wallet Points Reward */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-purple-600" />
                  <span>Wallet Points Reward:</span>
                </label>
                <input
                  type="number"
                  min={0}
                  value={walletPoints}
                  onChange={(e) => setWalletPoints(Number(e.target.value) || 0)}
                  placeholder="10"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-bold"
                />
              </div>

              {/* Festival Special Checkbox */}
              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="isFestSpecial"
                  checked={isFestivalSpecial}
                  onChange={(e) => setIsFestivalSpecial(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded"
                />
                <label htmlFor="isFestSpecial" className="font-bold text-slate-800 cursor-pointer">
                  🎁 Festival / Special Offer Product
                </label>
              </div>
            </div>

            {/* Batch & Expiry */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-200/70">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700">Batch Number (தொகுதி எண்)</label>
                  <button
                    type="button"
                    onClick={handleGenerateBatch}
                    className="text-[10px] text-emerald-700 font-bold hover:underline cursor-pointer"
                  >
                    ⚡ New Batch #
                  </button>
                </div>
                <input
                  type="text"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  placeholder="e.g. SS-BAT-202609-01"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-mono text-xs font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Expiry Date (காலாவதி தேதி)</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold"
                />
              </div>
            </div>

            {/* Flash Sale Timer */}
            <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasFlashSale}
                  onChange={(e) => setHasFlashSale(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded"
                />
                <span className="font-black text-amber-950 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>Time-Period Flash Sale with Animated Timer ⚡</span>
                </span>
              </label>

              {hasFlashSale && (
                <div className="pt-1 flex items-center gap-3">
                  <input
                    type="datetime-local"
                    value={flashSaleEndsAt}
                    onChange={(e) => setFlashSaleEndsAt(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-slate-900 font-semibold text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const in24h = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
                      setFlashSaleEndsAt(in24h);
                    }}
                    className="text-[10px] font-bold text-amber-800 bg-amber-200/80 hover:bg-amber-300 px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    +24 Hours
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Form Actions Footer */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-slate-600 font-bold hover:bg-slate-100 cursor-pointer transition-colors"
            >
              Cancel (ரத்து)
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-md cursor-pointer transition-all flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Save Product to Store (பொருளை சேமிக்கவும்)</span>
            </button>
          </div>
        </form>

        {isScannerOpen && (
          <BarcodeScannerModal
            isOpen={isScannerOpen}
            onClose={() => setIsScannerOpen(false)}
            onScanSuccess={(scanned) => {
              setBarcode(scanned);
              setIsScannerOpen(false);
            }}
          />
        )}
      </div>
    </div>
  );
};
