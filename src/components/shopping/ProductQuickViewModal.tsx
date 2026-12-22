import React, { useState, useEffect, useMemo } from 'react';
import { ShopProduct, ProductVariant, CartItem, AdminUser } from '../../types';
import {
  X,
  Star,
  Sparkles,
  ShieldCheck,
  Truck,
  Plus,
  Minus,
  Heart,
  Tag,
  Calendar,
  Layers,
  Award,
  Video,
  Edit3,
  CheckCircle2,
  Lock,
  Shield
} from 'lucide-react';
import { BarcodeDisplay } from './BarcodeDisplay';
import { DealCountdownTimer } from './DealCountdownTimer';
import { ProductShareButton } from './ProductShareButton';
import { ProductReviewsSection } from './ProductReviewsSection';
import { ProductEditorModal } from './ProductEditorModal';
import { AdminAuthModal } from '../AdminAuthModal';
import { updateProduct } from '../../utils/shopEngine';
import { getCurrentAdminUser } from '../../utils/adminUsers';

interface ProductQuickViewModalProps {
  product: ShopProduct | null;
  cartItem?: CartItem;
  isWishlisted: boolean;
  onClose: () => void;
  onAddToCart: (product: ShopProduct, variant: ProductVariant, quantity: number) => void;
  onUpdateQuantity: (productId: string, variantId: string, quantity: number) => void;
  onToggleWishlist: (productId: string) => void;
  onProductUpdated?: (updated: ShopProduct) => void;
  isAdminOrStaff?: boolean;
}

export const ProductQuickViewModal: React.FC<ProductQuickViewModalProps> = ({
  product,
  cartItem,
  isWishlisted,
  onClose,
  onAddToCart,
  onUpdateQuantity,
  onToggleWishlist,
  onProductUpdated,
  isAdminOrStaff: explicitIsAdminOrStaff
}) => {
  const [currentProduct, setCurrentProduct] = useState<ShopProduct | null>(product);

  const variants = useMemo(() => {
    if (currentProduct && Array.isArray(currentProduct.variants) && currentProduct.variants.length > 0) {
      return currentProduct.variants;
    }
    if (product && Array.isArray(product.variants) && product.variants.length > 0) {
      return product.variants;
    }
    return [
      {
        id: `${product?.id || 'p'}-default`,
        label: product?.unit || '1 unit',
        price: (product as any)?.price || 0,
        mrp: (product as any)?.mrp || (product as any)?.price || 0,
        inStock: true,
      },
    ];
  }, [currentProduct, product]);

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    variants[0]?.id || ''
  );
  const [isEditingProduct, setIsEditingProduct] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [editSuccessToast, setEditSuccessToast] = useState<string | null>(null);

  // Track active admin/staff user session
  const [adminUser, setAdminUser] = useState<AdminUser | null>(() => getCurrentAdminUser());

  useEffect(() => {
    const handleAuthChange = () => {
      setAdminUser(getCurrentAdminUser());
    };
    handleAuthChange();
    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('ss_admin_auth_changed', handleAuthChange);
    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('ss_admin_auth_changed', handleAuthChange);
    };
  }, []);

  useEffect(() => {
    setCurrentProduct(product);
    setSelectedVariantId(variants[0]?.id || '');
  }, [product, variants]);

  if (!product || !currentProduct) return null;

  // Determine whether current viewer is authorized (Admin or Staff)
  const isAuthorized = explicitIsAdminOrStaff !== undefined
    ? explicitIsAdminOrStaff
    : Boolean(adminUser);

  const currentVariant =
    variants.find((v) => v.id === selectedVariantId) ||
    variants[0] || {
      id: `${product.id || 'p'}-default`,
      label: product.unit || '1 unit',
      price: (product as any).price || 0,
      mrp: (product as any).mrp || (product as any).price || 0,
      inStock: true,
    };

  const discountPercent = currentVariant && currentVariant.mrp > currentVariant.price
    ? Math.round(((currentVariant.mrp - currentVariant.price) / currentVariant.mrp) * 100)
    : 0;

  const quantityInCart = cartItem?.quantity || 0;

  const handleOpenEditor = () => {
    if (isAuthorized) {
      setIsEditingProduct(true);
    } else {
      // Prompt staff/admin login
      setIsAuthModalOpen(true);
    }
  };

  const handleSaveProduct = (prodData: Omit<ShopProduct, 'id'>) => {
    if (!isAuthorized) {
      setIsAuthModalOpen(true);
      return;
    }

    updateProduct(currentProduct.id, prodData);
    const updated: ShopProduct = { ...currentProduct, ...prodData };
    setCurrentProduct(updated);
    setIsEditingProduct(false);
    setEditSuccessToast(`Product "${updated.name}" updated successfully! (பொருள் விபரங்கள் புதுப்பிக்கப்பட்டன)`);
    setTimeout(() => setEditSuccessToast(null), 5000);

    if (onProductUpdated) {
      onProductUpdated(updated);
    }

    // Broadcast change for other listeners (ShoppingView catalog, admin lists)
    window.dispatchEvent(new CustomEvent('ss_shop_products_changed', { detail: [updated] }));
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden relative text-left my-auto max-h-[92vh] flex flex-col">
          {/* Top Action Header Controls */}
          <div className="absolute top-4 right-4 flex items-center gap-2 z-20">
            {/* Edit Option Button - ONLY FOR ADMIN & STAFF */}
            {isAuthorized ? (
              <button
                type="button"
                onClick={handleOpenEditor}
                id="btn-edit-item-information"
                className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/25 transition-all cursor-pointer group active:scale-95"
                title={`Logged in as ${adminUser?.fullName || 'Staff / Admin'} • Click to Edit Product`}
              >
                <Edit3 className="w-3.5 h-3.5 text-emerald-100 group-hover:scale-110 transition-transform" />
                <span>Edit Item</span>
                <span className="text-[10px] bg-emerald-800/80 px-1.5 py-0.5 rounded-full text-emerald-100 font-semibold uppercase">
                  {adminUser?.role === 'super_admin' ? 'Admin' : 'Staff'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenEditor}
                id="btn-staff-login-edit-item"
                className="px-2.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
                title="Staff / Admin: Click to authenticate and edit item options"
              >
                <Lock className="w-3 h-3 text-slate-500" />
                <span>Staff/Admin Edit</span>
              </button>
            )}

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-800 rounded-full bg-white/90 hover:bg-slate-100 transition-colors cursor-pointer border border-slate-200/80 shadow-xs"
              title="Close (மூடு)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Product Visual Header */}
          <div className="bg-gradient-to-br from-fuchsia-50/60 via-pink-50/40 to-slate-50 p-6 flex flex-col items-center justify-center border-b border-slate-100 relative shrink-0">
            <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-3xl bg-white shadow-md border border-slate-100 flex items-center justify-center overflow-hidden">
              <img
                src={currentProduct.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80'}
                alt={currentProduct.name}
                className="w-full h-full object-cover rounded-3xl"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
                }}
              />
            </div>

            {/* Product Video Demo Link (if available) */}
            {currentProduct.videoUrl && (
              <a
                href={currentProduct.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 px-3.5 py-1.5 rounded-full bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Video className="w-3.5 h-3.5 text-purple-200" />
                <span>Watch Product Video Demo (வீடியோ பார்க்க)</span>
              </a>
            )}

            <div className="absolute bottom-3 left-4 flex flex-wrap items-center gap-1.5">
              {currentProduct.badge && (
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-pink-100 text-[#E6007E] border border-pink-200">
                  {currentProduct.badge}
                </span>
              )}
              {currentProduct.isFestivalSpecial && (
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 flex items-center gap-1 shadow-xs">
                  <Sparkles className="w-3 h-3 text-amber-900" />
                  <span>Festival Special</span>
                </span>
              )}
              {currentProduct.walletPoints ? (
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200 flex items-center gap-1">
                  <span>🪙 +{currentProduct.walletPoints} SS Coins</span>
                </span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => onToggleWishlist(currentProduct.id)}
              className={`absolute top-4 left-4 p-2 rounded-full border transition-colors cursor-pointer ${
                isWishlisted
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : 'bg-white border-slate-200 text-slate-400 hover:text-rose-500'
              }`}
              title="Add to Wishlist"
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>
          </div>

          {/* Edit Success Notification Banner */}
          {editSuccessToast && (
            <div className="mx-4 mt-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs flex items-center justify-between gap-2 animate-fadeIn shrink-0 shadow-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-bold">{editSuccessToast}</span>
              </div>
              <button
                type="button"
                onClick={() => setEditSuccessToast(null)}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 px-2 py-0.5 rounded cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Animated Flash Sale Deal Timer (if active) */}
          {(currentProduct.hasFlashSale || currentProduct.isFestivalSpecial) && (
            <div className="px-5 pt-3 shrink-0">
              <DealCountdownTimer targetDate={currentProduct.flashSaleEndsAt} />
            </div>
          )}

          {/* Product Details Scrollable Body */}
          <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">
                  {currentProduct.brand} • SS Super Market Direct
                </span>
                <span className="text-[11px] font-bold text-[#E6007E] bg-pink-50 px-2 py-0.5 rounded-md uppercase">
                  {currentProduct.category.replace('_', ' ')}
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                {currentProduct.name}
              </h3>
              <p className="text-sm font-semibold text-slate-500">{currentProduct.tamilName}</p>

              <div className="flex items-center gap-2 mt-2">
                <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg text-amber-700 text-xs font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>{currentProduct.rating.toFixed(1)}</span>
                </div>
                <span className="text-xs text-slate-400 font-medium">
                  ({currentProduct.reviewCount} customer reviews)
                </span>
              </div>
            </div>

            {/* Variants Selector */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Select Pack / Variant (அளவு தேர்வு):
              </label>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer text-left ${
                      v.id === selectedVariantId
                        ? 'border-[#E6007E] bg-pink-50/50 text-[#E6007E] ring-2 ring-pink-500/20'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                    }`}
                  >
                    <div className="font-extrabold">{v.label}</div>
                    <div className="text-[11px] font-mono mt-0.5">
                      <span className="text-slate-900 font-black">₹{v.price}</span>
                      {v.mrp > v.price && (
                        <span className="text-slate-400 line-through ml-1.5 font-normal">₹{v.mrp}</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Single vs Bulk Wholesale Rate Comparison Card */}
            {currentVariant?.bulkPrice && (
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50/90 via-orange-50/60 to-yellow-50/90 border border-amber-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-600" />
                    <span>Wholesale Tiered Pricing (மொத்த விலை சலுகை)</span>
                  </span>
                  <span className="text-[10px] font-black bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">
                    SAVE ₹{currentVariant.price - currentVariant.bulkPrice}/pc
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-xl bg-white/80 border border-amber-100 text-left">
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">
                      Single Piece (1 pc)
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-base font-black text-slate-900 font-mono">
                        ₹{currentVariant.price}
                      </span>
                      <span className="text-[10px] text-slate-400 line-through font-mono">
                        ₹{currentVariant.mrp}
                      </span>
                    </div>
                  </div>

                  <div className="p-2 rounded-xl bg-amber-100/60 border border-amber-300 text-left">
                    <span className="text-[10px] text-amber-800 font-black block uppercase">
                      Wholesale ({currentVariant.bulkMinQty || 3}+ pcs)
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-base font-black text-amber-900 font-mono">
                        ₹{currentVariant.bulkPrice}
                      </span>
                      <span className="text-[10px] text-amber-700 font-bold font-sans">
                        / piece
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Specifications: Barcode, Batch, Expiry, Brand + Quick Edit (Only for Admin & Staff) */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-slate-500" />
                  <span>Inventory & Product Specifications</span>
                </h4>

                {/* Edit Button - ONLY FOR ADMIN & STAFF */}
                {isAuthorized ? (
                  <button
                    type="button"
                    onClick={handleOpenEditor}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3 text-emerald-600" />
                    <span>Edit Specs (Staff)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsAuthModalOpen(true)}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-slate-600 px-2 py-0.5 rounded transition-colors cursor-pointer hover:bg-slate-100"
                    title="Staff & Admin Login to Edit Specifications"
                  >
                    <Lock className="w-2.5 h-2.5 text-slate-400" />
                    <span>Staff Edit</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {currentProduct.brand && (
                  <div className="p-2 rounded-xl bg-white border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Brand</span>
                    <span className="font-bold text-slate-800">{currentProduct.brand}</span>
                  </div>
                )}
                {currentProduct.sku && (
                  <div className="p-2 rounded-xl bg-white border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">SKU Code</span>
                    <span className="font-mono font-bold text-slate-800">{currentProduct.sku}</span>
                  </div>
                )}
                {currentProduct.warranty && (
                  <div className="p-2 rounded-xl bg-blue-50/80 border border-blue-200">
                    <span className="text-[10px] text-blue-600 font-bold block uppercase">Warranty</span>
                    <span className="font-bold text-blue-900">{currentProduct.warranty}</span>
                  </div>
                )}
                {currentProduct.batchNumber && (
                  <div className="p-2 rounded-xl bg-white border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Batch No.</span>
                    <span className="font-mono font-bold text-slate-800">{currentProduct.batchNumber}</span>
                  </div>
                )}
                {currentProduct.expiryDate && (
                  <div className="p-2 rounded-xl bg-white border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Best Before / Expiry</span>
                    <span className="font-mono font-bold text-emerald-700 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>{currentProduct.expiryDate}</span>
                    </span>
                  </div>
                )}
                {currentProduct.unit && (
                  <div className="p-2 rounded-xl bg-white border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Unit Type</span>
                    <span className="font-bold text-slate-800">{currentProduct.unit}</span>
                  </div>
                )}
              </div>

              {/* Barcode Strip */}
              {currentProduct.barcode && (
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold block mb-1">
                    Product Barcode (பார்கோடு)
                  </span>
                  <BarcodeDisplay code={currentProduct.barcode} />
                </div>
              )}
            </div>

            {/* Description & Tamil Notes */}
            <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/70 space-y-2">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Product Overview (பொருள் விபரம்)
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">{currentProduct.description}</p>
              {currentProduct.tamilDescription && (
                <p className="text-xs text-fuchsia-950 font-medium leading-relaxed pt-1 border-t border-slate-200">
                  {currentProduct.tamilDescription}
                </p>
              )}
            </div>

            {/* 1-Click Share Product Option */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Share Deal with Friends & Family (பகிரவும்):
              </label>
              <ProductShareButton product={currentProduct} selectedVariant={currentVariant} />
            </div>

            {/* Delivery & Trust Highlights */}
            <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold text-slate-600">
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
                <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Fast 2-Hour Delivery</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-blue-50 text-blue-800 border border-blue-200">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span>100% Genuine Guarantee</span>
              </div>
            </div>

            {/* Customer Reviews & Write Review Section */}
            <ProductReviewsSection product={currentProduct} />
          </div>

          {/* Footer Add to Cart Bar */}
          <div className="p-4 sm:p-5 border-t border-slate-100 bg-white flex items-center justify-between gap-4 shrink-0">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-black text-slate-900 font-mono">
                  ₹{currentVariant.price}
                </span>
                {currentVariant.mrp > currentVariant.price && (
                  <span className="text-xs text-slate-400 line-through font-mono">
                    ₹{currentVariant.mrp}
                  </span>
                )}
              </div>
              {discountPercent > 0 && (
                <span className="text-[11px] font-bold text-emerald-600">
                  Save ₹{currentVariant.mrp - currentVariant.price} ({discountPercent}% OFF)
                </span>
              )}
            </div>

            {quantityInCart === 0 ? (
              <button
                type="button"
                onClick={() => onAddToCart(currentProduct, currentVariant, 1)}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#E6007E] to-rose-600 hover:from-[#c8006e] hover:to-rose-700 text-white font-black text-sm shadow-md shadow-pink-500/20 transition-all cursor-pointer flex items-center gap-2 active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-pink-50 border border-pink-200 rounded-2xl px-3 py-1.5 text-slate-900 font-bold shadow-xs">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateQuantity(currentProduct.id, currentVariant.id, quantityInCart - 1)
                  }
                  className="w-8 h-8 rounded-xl bg-white text-slate-700 hover:bg-pink-100 flex items-center justify-center transition-colors cursor-pointer border border-pink-100"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-base font-black font-mono px-2 text-[#E6007E]">
                  {quantityInCart} in Cart
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateQuantity(currentProduct.id, currentVariant.id, quantityInCart + 1)
                  }
                  className="w-8 h-8 rounded-xl bg-[#E6007E] text-white hover:bg-[#c8006e] flex items-center justify-center transition-colors cursor-pointer shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Staff & Admin Authentication Modal */}
      {isAuthModalOpen && (
        <AdminAuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={(user) => {
            setIsAuthModalOpen(false);
            if (user) {
              setAdminUser(user);
              setIsEditingProduct(true);
            }
          }}
        />
      )}

      {/* Embedded Product Editor Modal (Only rendered when authorized) */}
      {isEditingProduct && isAuthorized && (
        <ProductEditorModal
          product={currentProduct}
          onClose={() => setIsEditingProduct(false)}
          onSave={handleSaveProduct}
        />
      )}
    </>
  );
};
