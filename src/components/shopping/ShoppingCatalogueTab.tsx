import React, { useState, useMemo } from 'react';
import { Search, X, Sparkles, Filter, CheckCircle2 } from 'lucide-react';
import { ShopProduct, ShopCategory, CartItem, ProductVariant } from '../../types';
import { GROCERY_BRANDS, BrandCircleInfo } from '../../data/groceryBrands';
import { SHOP_CATEGORIES } from '../../data/groceryProducts';
import { ProductCard } from './ProductCard';

interface ShoppingCatalogueTabProps {
  products: ShopProduct[];
  cartItems: CartItem[];
  onAddToCart: (product: ShopProduct, variant: ProductVariant, quantity: number) => void;
  onUpdateQuantity: (productId: string, variantId: string, quantity: number) => void;
  onQuickView: (product: ShopProduct) => void;
  onToggleWishlist: (productId: string) => void;
  wishlistIds: string[];
}

export const ShoppingCatalogueTab: React.FC<ShoppingCatalogueTabProps> = ({
  products,
  cartItems,
  onAddToCart,
  onUpdateQuantity,
  onQuickView,
  onToggleWishlist,
  wishlistIds
}) => {
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<ShopCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Calculate product count per brand
  const brandCounts = useMemo(() => {
    const counts: Record<string, number> = { all: products.length };
    products.forEach((p) => {
      counts[p.brand] = (counts[p.brand] || 0) + 1;
    });
    return counts;
  }, [products]);

  // Filtered products based on brand, category, and search query
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Brand filter
      if (selectedBrand !== 'all') {
        const pBrand = p.brand.toLowerCase();
        const sBrand = selectedBrand.toLowerCase();
        const matchesBrand = pBrand.includes(sBrand) || sBrand.includes(pBrand);
        if (!matchesBrand) return false;
      }

      // Category filter
      if (selectedCategory !== 'all' && p.category !== selectedCategory) {
        return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesTamil = p.tamilName?.toLowerCase().includes(q);
        const matchesBrand = p.brand.toLowerCase().includes(q);
        const matchesTags = p.tags?.some((t) => t.toLowerCase().includes(q));
        if (!matchesName && !matchesTamil && !matchesBrand && !matchesTags) {
          return false;
        }
      }

      return true;
    });
  }, [products, selectedBrand, selectedCategory, searchQuery]);

  return (
    <div className="w-full flex flex-col gap-6 text-left">
      {/* 1. BRAND CIRCLES SECTION (Top Brand Carousel / Grid) */}
      <section
        id="catalogue-brand-circles-section"
        className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs p-4 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🏷️</span>
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                Brands • முன்னணி பிராண்டுகள்
              </h2>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-pink-100 text-[#E6007E]">
                Official Brands
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              பிராண்ட் லோகோ-வை கிளிக் செய்து அந்த பிராண்டின் அனைத்து பொருட்களையும் பாருங்கள்
            </p>
          </div>

          {selectedBrand !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedBrand('all')}
              className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear Brand Filter (அனைத்தும்)</span>
            </button>
          )}
        </div>

        {/* Circular Brand Badges (Horizontal scroll on mobile, wrap on tablet/desktop) */}
        <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto pb-3 pt-1 scrollbar-thin">
          {GROCERY_BRANDS.map((brand: BrandCircleInfo) => {
            const isSelected = selectedBrand.toLowerCase() === brand.id.toLowerCase();
            const count = brand.id === 'all' ? products.length : (brandCounts[brand.name] || 0);

            return (
              <button
                key={brand.id}
                type="button"
                id={`brand-circle-${brand.id}`}
                onClick={() => setSelectedBrand(brand.id)}
                className={`group flex flex-col items-center gap-1.5 shrink-0 transition-all cursor-pointer focus:outline-hidden ${
                  isSelected ? 'scale-105' : 'hover:scale-105 opacity-90 hover:opacity-100'
                }`}
              >
                {/* Outer Circle Ring */}
                <div
                  className={`w-16 h-16 sm:w-18 sm:h-18 rounded-full p-0.5 transition-all flex items-center justify-center relative shadow-sm ${
                    isSelected
                      ? `ring-3 sm:ring-4 ${brand.ringColor} shadow-md`
                      : 'border-2 border-slate-200 hover:border-pink-300'
                  }`}
                >
                  {/* Inner Logo Circle */}
                  <div
                    className={`w-full h-full rounded-full ${brand.bgColor} ${brand.textColor} flex flex-col items-center justify-center p-1 relative overflow-hidden`}
                  >
                    <span className="text-2xl sm:text-3xl leading-none filter drop-shadow-xs">
                      {brand.emblemEmoji}
                    </span>
                    {isSelected && (
                      <span className="absolute bottom-1 right-1 w-3.5 h-3.5 rounded-full bg-white text-emerald-600 flex items-center justify-center shadow-xs">
                        <CheckCircle2 className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  {/* Badge Counter */}
                  {count > 0 && (
                    <span
                      className={`absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full text-[9px] font-black shadow-xs ${
                        isSelected
                          ? 'bg-[#E6007E] text-white'
                          : 'bg-slate-800 text-white'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </div>

                {/* Brand Name & Tamil Subtitle */}
                <div className="text-center w-20 truncate">
                  <p
                    className={`text-[11px] sm:text-xs font-black truncate leading-tight ${
                      isSelected ? 'text-[#E6007E]' : 'text-slate-800 group-hover:text-slate-900'
                    }`}
                  >
                    {brand.name}
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium truncate leading-none mt-0.5">
                    {brand.tamilName}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. SEARCH & CATEGORY FILTER BAR */}
      <section className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col gap-3.5">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Active Filter Status */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <Filter className="w-4 h-4 text-[#E6007E]" />
            <span className="text-xs font-bold text-slate-700">
              {selectedBrand !== 'all' ? (
                <>
                  Showing Brand: <span className="font-black text-[#E6007E]">{selectedBrand}</span>
                </>
              ) : (
                'All Categories & Brands'
              )}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono">
              {filteredProducts.length} items
            </span>
          </div>

          {/* Search Box */}
          <div className="w-full md:w-80 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products in catalogue..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:border-[#E6007E] focus:bg-white text-xs font-medium focus:outline-hidden transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {SHOP_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                id={`cat-pill-${cat.id}`}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <span>{cat.emoji || cat.iconEmoji}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. PRODUCTS GRID */}
      <section id="catalogue-products-grid">
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-10 text-center flex flex-col items-center justify-center gap-3">
            <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center text-3xl">
              🔍
            </div>
            <h3 className="text-base font-black text-slate-800">
              No products found in this selection
            </h3>
            <p className="text-xs text-slate-500 max-w-sm">
              தேர்ந்தெடுக்கப்பட்ட பிராண்ட் அல்லது பிரிவில் பொருட்கள் இல்லை. Clear filter செய்து மற்ற பொருட்களை பாருங்கள்.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedBrand('all');
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="mt-2 px-4 py-2 rounded-xl bg-[#E6007E] text-white text-xs font-bold hover:bg-[#c8006e] transition-colors cursor-pointer"
            >
              Reset Filters (அனைத்து பொருட்களையும் காட்டு)
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {filteredProducts.map((product) => {
              const itemInCart = cartItems.find((it) => it.productId === product.id);

              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartItem={itemInCart}
                  onAddToCart={onAddToCart}
                  onUpdateQuantity={onUpdateQuantity}
                  onQuickView={onQuickView}
                  onToggleWishlist={onToggleWishlist}
                  isWishlisted={wishlistIds.includes(product.id)}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
