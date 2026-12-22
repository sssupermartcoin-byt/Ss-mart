import React, { useState } from 'react';
import { ShopProduct, ProductVariant, CartItem } from '../../types';
import { Plus, Minus, Heart } from 'lucide-react';

interface ProductCardProps {
  product: ShopProduct;
  cartItem?: CartItem;
  isWishlisted: boolean;
  themeId?: string;
  onAddToCart: (product: ShopProduct, variant: ProductVariant, quantity: number) => void;
  onUpdateQuantity: (productId: string, variantId: string, quantity: number) => void;
  onToggleWishlist: (productId: string) => void;
  onQuickView: (product: ShopProduct) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  cartItem,
  isWishlisted,
  onAddToCart,
  onUpdateQuantity,
  onToggleWishlist,
  onQuickView,
}) => {
  if (!product) return null;

  const variants: ProductVariant[] =
    Array.isArray(product.variants) && product.variants.length > 0
      ? product.variants
      : [
          {
            id: `${product.id || 'p'}-default`,
            label: product.unit || '1 unit',
            price: (product as any).price || 0,
            mrp: (product as any).mrp || (product as any).price || 0,
            inStock: true,
          },
        ];

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    variants[0]?.id || ''
  );

  const currentVariant: ProductVariant =
    variants.find((v) => v.id === selectedVariantId) ||
    variants[0] || {
      id: `${product.id || 'p'}-default`,
      label: product.unit || '1 unit',
      price: (product as any).price || 0,
      mrp: (product as any).mrp || (product as any).price || 0,
      inStock: true,
    };

  const discountPercent =
    currentVariant && currentVariant.mrp > currentVariant.price
      ? Math.round(((currentVariant.mrp - currentVariant.price) / currentVariant.mrp) * 100)
      : 0;

  const quantityInCart = cartItem?.quantity || 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-3.5 flex flex-col justify-between hover:border-slate-300 transition-colors shadow-xs relative text-left">
      {/* Top Header Row: Discount Badge & Wishlist Heart */}
      <div className="flex items-center justify-between gap-1 mb-1.5">
        {discountPercent > 0 ? (
          <span className="text-[10px] font-black bg-rose-50 text-rose-600 border border-rose-200 px-1.5 py-0.5 rounded-md">
            {discountPercent}% OFF
          </span>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
          title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
        >
          <Heart
            className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`}
          />
        </button>
      </div>

      {/* 1. PRODUCT IMAGE (Clean, White Background, Fast Loading) */}
      <div
        onClick={() => onQuickView(product)}
        className="cursor-pointer flex items-center justify-center p-2 rounded-xl bg-white select-none"
      >
        <img
          src={
            product.imageUrl ||
            'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80'
          }
          alt={product.name}
          loading="lazy"
          className="w-28 h-28 sm:w-32 sm:h-32 object-contain mx-auto"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
          }}
        />
      </div>

      {/* 2. PRODUCT NAME & PACK DETAILS */}
      <div className="mt-2 flex-1 flex flex-col justify-between">
        <div onClick={() => onQuickView(product)} className="cursor-pointer">
          <h3
            className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 leading-snug hover:text-[#E6007E] transition-colors"
            title={product.name}
          >
            {product.name}
          </h3>
          {product.tamilName && (
            <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5 font-medium">
              {product.tamilName}
            </p>
          )}

          {/* Unit / Pack size */}
          {variants.length > 1 ? (
            <div className="flex items-center gap-1 overflow-x-auto py-1.5 no-scrollbar">
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedVariantId(v.id);
                  }}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md border whitespace-nowrap cursor-pointer ${
                    selectedVariantId === v.id
                      ? 'bg-pink-50 border-[#E6007E] text-[#E6007E]'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 mt-1 font-medium">
              {currentVariant.label}
            </p>
          )}
        </div>

        {/* 3. PRICE & 4. ADD TO CART BUTTON */}
        <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm sm:text-base font-black text-slate-900 font-mono">
                ₹{currentVariant.price}
              </span>
              {currentVariant.mrp > currentVariant.price && (
                <span className="text-[10px] sm:text-xs text-slate-400 line-through font-mono">
                  ₹{currentVariant.mrp}
                </span>
              )}
            </div>
            {currentVariant.mrp > currentVariant.price && (
              <span className="text-[9px] font-bold text-emerald-600 block">
                Save ₹{currentVariant.mrp - currentVariant.price}
              </span>
            )}
          </div>

          {/* ADD CART BUTTON */}
          {quantityInCart === 0 ? (
            <button
              type="button"
              onClick={() => onAddToCart(product, currentVariant, 1)}
              className="px-3.5 py-1.5 rounded-xl bg-[#E6007E] hover:bg-[#c8006e] text-white text-xs font-black shadow-xs transition-colors cursor-pointer flex items-center gap-1 active:scale-95 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ADD</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 bg-pink-50 border border-pink-200 rounded-xl px-1.5 py-1 font-bold shrink-0">
              <button
                type="button"
                onClick={() =>
                  onUpdateQuantity(product.id, currentVariant.id, quantityInCart - 1)
                }
                className="w-5 h-5 rounded-lg bg-white text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer border border-slate-200"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="text-xs font-black font-mono px-1 text-[#E6007E]">
                {quantityInCart}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateQuantity(product.id, currentVariant.id, quantityInCart + 1)
                }
                className="w-5 h-5 rounded-lg bg-[#E6007E] text-white flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
