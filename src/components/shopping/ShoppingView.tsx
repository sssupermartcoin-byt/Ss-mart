import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  ShopProduct,
  ShopCategory,
  CartItem,
  ProductVariant,
  ShopOrder,
  CustomerAccount
} from '../../types';
import {
  SHOP_CATEGORIES,
  STORE_COUPONS
} from '../../data/groceryProducts';
import {
  getStoredProducts,
  getStoreConfig,
  getStoredCart,
  saveStoredCart,
  clearStoredCart,
  getStoredWishlist,
  toggleStoredWishlist,
  getStoredOrders,
  updateOrderStatus
} from '../../utils/shopEngine';
import {
  SHOP_THEMES,
  ShopThemeId,
  getStoredShopThemeId,
  setStoredShopThemeId
} from '../../utils/shopTheme';
import { ProductCard } from './ProductCard';
import { ProductQuickViewModal } from './ProductQuickViewModal';
import { CartDrawer } from './CartDrawer';
import { CheckoutModal } from './CheckoutModal';
import { OrderConfirmationModal } from './OrderConfirmationModal';
import { OrdersHistoryModal } from './OrdersHistoryModal';
import { ShoppingBottomNav, ShoppingTabType } from './ShoppingBottomNav';
export type { ShoppingTabType };
import { ShoppingCatalogueTab } from './ShoppingCatalogueTab';
import { ShoppingOrdersTab } from './ShoppingOrdersTab';
import { ShoppingSellTab } from './ShoppingSellTab';
import { ShoppingProfileTab } from './ShoppingProfileTab';
import {
  Search,
  ShoppingBag,
  Heart,
  Package,
  Sparkles,
  ArrowLeft,
  Truck,
  Filter,
  SlidersHorizontal,
  ChevronRight,
  MapPin,
  Flame,
  CheckCircle,
  X,
  LayoutGrid,
  Layers,
  Store,
  User,
  Grid,
  Palette,
  MessageCircle,
  ShieldCheck
} from 'lucide-react';
import { SSLogo } from '../SSLogo';

export interface ShoppingViewProps {
  customer?: CustomerAccount | null;
  initialTab?: ShoppingTabType;
  onBackToDashboard: () => void;
  onStartScratch?: (billNo: string, amount: number) => void;
  onUpdateCustomer?: (updated: CustomerAccount) => void;
  onOpenLogin?: () => void;
  onOpenAdmin?: () => void;
}

export const ShoppingView: React.FC<ShoppingViewProps> = ({
  customer,
  initialTab = 'home',
  onBackToDashboard,
  onStartScratch,
  onUpdateCustomer,
  onOpenLogin,
  onOpenAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<ShoppingTabType>(initialTab);

  // Ecommerce Theme state (Defaults to Magenta per user request)
  const [themeId, setThemeId] = useState<ShopThemeId>(() => getStoredShopThemeId());
  const currentTheme = SHOP_THEMES[themeId] || SHOP_THEMES.magenta;

  useEffect(() => {
    const handleThemeChange = (e: any) => {
      if (e.detail && e.detail in SHOP_THEMES) {
        setThemeId(e.detail);
      }
    };
    window.addEventListener('ss_shop_theme_changed', handleThemeChange);
    return () => window.removeEventListener('ss_shop_theme_changed', handleThemeChange);
  }, []);

  const handleSelectTheme = (newThemeId: ShopThemeId) => {
    setThemeId(newThemeId);
    setStoredShopThemeId(newThemeId);
  };

  // Sync if initialTab prop changes externally
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const customerPhone = customer?.whatsappNumber || '';

  // Products state
  const [products, setProducts] = useState<ShopProduct[]>(() => getStoredProducts());
  const [storeConfig] = useState(() => getStoreConfig());

  useEffect(() => {
    const handleProductsChange = () => {
      setProducts(getStoredProducts());
    };
    window.addEventListener('ss_shop_products_changed', handleProductsChange);
    return () => window.removeEventListener('ss_shop_products_changed', handleProductsChange);
  }, []);

  // Cart state
  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    getStoredCart(customerPhone)
  );

  // Wishlist state
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    getStoredWishlist(customerPhone)
  );

  // Orders state
  const [orders, setOrders] = useState<ShopOrder[]>(() =>
    getStoredOrders(customerPhone)
  );

  // Active filters & Category-wise separation
  const [selectedCategory, setSelectedCategory] = useState<ShopCategory>('all');
  const [viewMode, setViewMode] = useState<'by_category' | 'grid'>('by_category');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<'all' | 'festival' | 'under99' | 'daily'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price_low' | 'price_high' | 'discount'>('featured');
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);

  // Modals state
  const [quickViewProduct, setQuickViewProduct] = useState<ShopProduct | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<ShopOrder | null>(null);

  // Cart summary passed to checkout
  const [cartSummary, setCartSummary] = useState({
    subtotal: 0,
    mrpTotal: 0,
    savingsTotal: 0,
    couponCode: undefined as string | undefined,
    couponDiscount: 0,
    pointsRedeemed: 0,
    pointsDiscount: 0,
    deliveryFee: 0,
    totalAmount: 0,
  });

  // Track customer change to reload cart without transferring guest items
  const prevCustomerPhoneRef = useRef<string | undefined>(customerPhone);
  const isSwitchingAccountRef = useRef<boolean>(false);

  useEffect(() => {
    if (prevCustomerPhoneRef.current !== customerPhone) {
      prevCustomerPhoneRef.current = customerPhone;
      isSwitchingAccountRef.current = true;
      setCartItems(getStoredCart(customerPhone));
      setWishlistIds(getStoredWishlist(customerPhone));
      setOrders(getStoredOrders(customerPhone));
      // Re-enable sync after state update completes
      const t = setTimeout(() => {
        isSwitchingAccountRef.current = false;
      }, 80);
      return () => clearTimeout(t);
    }
  }, [customerPhone]);

  // Sync cart to storage only when user purposefully changes cart
  useEffect(() => {
    if (!isSwitchingAccountRef.current) {
      saveStoredCart(cartItems, customerPhone);
    }
  }, [cartItems, customerPhone]);

  // Cart operations
  const handleAddToCart = (
    product: ShopProduct,
    variant: ProductVariant,
    quantity: number
  ) => {
    setCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (it) => it.productId === product.id && it.variantId === variant.id
      );
      if (existingIdx > -1) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: updated[existingIdx].quantity + quantity,
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          product,
          variantId: variant.id,
          variant,
          quantity,
        },
      ];
    });
  };

  const handleUpdateQuantity = (
    productId: string,
    variantId: string,
    quantity: number
  ) => {
    setCartItems((prev) => {
      if (quantity <= 0) {
        return prev.filter(
          (it) => !(it.productId === productId && it.variantId === variantId)
        );
      }
      return prev.map((it) =>
        it.productId === productId && it.variantId === variantId
          ? { ...it, quantity }
          : it
      );
    });
  };

  const handleClearCart = () => {
    clearStoredCart(customerPhone);
    setCartItems([]);
  };

  const handleToggleWishlist = (productId: string) => {
    const updated = toggleStoredWishlist(productId, customerPhone);
    setWishlistIds(updated);
  };

  const handleProceedToCheckout = (summary: typeof cartSummary) => {
    setCartSummary(summary);
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  const handleOrderSuccess = (order: ShopOrder) => {
    clearStoredCart(customerPhone);
    setCartItems([]);
    setOrders((prev) => [order, ...prev]);
    setIsCheckoutOpen(false);
    setConfirmedOrder(order);
  };

  const handleReorder = (order: ShopOrder) => {
    // Add all order items back to cart
    const itemsToAdd: CartItem[] = [];
    order.items.forEach((ordItem) => {
      const prod = products.find((p) => p.id === ordItem.productId);
      if (prod) {
        const variant =
          prod.variants?.find((v) => v.label === ordItem.variantLabel) ||
          prod.variants?.[0] || {
            id: `${prod.id}-default`,
            label: prod.unit || '1 unit',
            price: (prod as any).price || 0,
            mrp: (prod as any).mrp || (prod as any).price || 0,
            inStock: true,
          };
        itemsToAdd.push({
          productId: prod.id,
          product: prod,
          variantId: variant.id,
          variant,
          quantity: ordItem.quantity,
        });
      }
    });

    if (itemsToAdd.length > 0) {
      setCartItems((prev) => {
        const merged = [...prev];
        itemsToAdd.forEach((newItem) => {
          const idx = merged.findIndex(
            (m) =>
              m.productId === newItem.productId &&
              m.variantId === newItem.variantId
          );
          if (idx > -1) {
            merged[idx].quantity += newItem.quantity;
          } else {
            merged.push(newItem);
          }
        });
        return merged;
      });
      setIsCartOpen(true);
    }
  };

  const handleCancelOrder = (orderId: string, reason: string) => {
    updateOrderStatus(orderId, 'cancelled', `Reason: ${reason}`);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, orderStatus: 'cancelled', notes: `Reason: ${reason}` }
          : o
      )
    );
  };

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let list = [...products];

    // Category filter
    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.category === selectedCategory);
    }

    // Wishlist filter
    if (showWishlistOnly) {
      list = list.filter((p) => wishlistIds.includes(p.id));
    }

    // Quick filter
    if (quickFilter === 'festival') {
      list = list.filter((p) => p.isFestivalSpecial || p.category === 'pooja_festival');
    } else if (quickFilter === 'under99') {
      list = list.filter((p) => p.variants.some((v) => v.price < 99));
    } else if (quickFilter === 'daily') {
      list = list.filter(
        (p) =>
          p.category === 'grocery_staples' ||
          p.category === 'dairy_bakery' ||
          p.category === 'fruits_veggies'
      );
    }

    // Search query filter (matches english name, tamil name, brand, or tags)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.tamilName.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Sorting
    if (sortBy === 'price_low') {
      list.sort((a, b) => (a.variants?.[0]?.price || 0) - (b.variants?.[0]?.price || 0));
    } else if (sortBy === 'price_high') {
      list.sort((a, b) => (b.variants?.[0]?.price || 0) - (a.variants?.[0]?.price || 0));
    } else if (sortBy === 'discount') {
      list.sort((a, b) => {
        const mrpA = a.variants?.[0]?.mrp || a.variants?.[0]?.price || 1;
        const priceA = a.variants?.[0]?.price || 0;
        const discA = mrpA > priceA ? (mrpA - priceA) / mrpA : 0;

        const mrpB = b.variants?.[0]?.mrp || b.variants?.[0]?.price || 1;
        const priceB = b.variants?.[0]?.price || 0;
        const discB = mrpB > priceB ? (mrpB - priceB) / mrpB : 0;
        return discB - discA;
      });
    }

    return list;
  }, [
    products,
    selectedCategory,
    showWishlistOnly,
    wishlistIds,
    quickFilter,
    searchQuery,
    sortBy,
  ]);

  // Category item counts
  const categoryItemCounts = useMemo(() => {
    const counts: Record<string, number> = { all: products.length };
    products.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [products]);

  const activeCategoryObj = useMemo(() => {
    return SHOP_CATEGORIES.find((c) => c.id === selectedCategory);
  }, [selectedCategory]);

  const totalCartCount = cartItems.reduce((acc, i) => acc + i.quantity, 0);
  const totalCartAmount = cartItems.reduce(
    (acc, i) => acc + i.variant.price * i.quantity,
    0
  );

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col gap-4 text-left pb-28 bg-white">
      {/* Top Store Header Bar with Theme Integration */}
      <div className={`bg-white rounded-2xl sm:rounded-3xl border ${currentTheme.headerBorder} shadow-xs p-3.5 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-3.5 sticky top-2 z-30 backdrop-blur-md bg-white/95 transition-all`}>
        {/* Left: Back & Branding */}
        <div className="flex items-center justify-between w-full md:w-auto gap-3">
          {customer ? (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="p-2 sm:px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold shrink-0"
              title="Return to Customer Account Hub (முகப்பு பக்கம்)"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">My Account</span>
            </button>
          ) : (
            <button
              type="button"
              id="btn-header-login"
              onClick={onOpenLogin || onBackToDashboard}
              className={`px-3 py-2 rounded-xl ${currentTheme.primaryButton} ${currentTheme.primaryButtonHover} transition-all cursor-pointer flex items-center gap-1.5 text-xs font-black shadow-xs shrink-0 active:scale-95`}
              title="Customer Login / Sign In (உள்நுழைவு)"
            >
              <User className="w-3.5 h-3.5" />
              <span>Login</span>
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <SSLogo size="xs" className="p-1 bg-slate-50 rounded-xl border border-slate-200 shrink-0 shadow-2xs" />
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-sm sm:text-base font-black text-slate-900 leading-tight">
                  SS Super Market Online
                </h1>
                <a
                  href="https://sssmart.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition-colors"
                >
                  sssmart.in
                </a>
                <a
                  href="https://wa.me/917299399199"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 hover:bg-emerald-100 transition-colors"
                  title="WhatsApp for Offer Updates: 7299399199"
                >
                  <MessageCircle className="w-2.5 h-2.5 text-emerald-600" />
                  <span>Offer Updates: 72993 99199</span>
                </a>
              </div>
              <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Truck className="w-3 h-3 text-emerald-600" />
                <span>Express 2-Hr Home Delivery (உடனடி டெலிவரி)</span>
              </p>
            </div>
          </div>

          {/* Mobile Right Controls: Login/Profile + Mobile Cart Trigger */}
          <div className="flex items-center gap-2 md:hidden">
            {customer ? (
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="p-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer"
                title="Profile"
              >
                <User className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin || onBackToDashboard}
                className={`px-2.5 py-1.5 rounded-xl ${currentTheme.primaryButton} text-white text-[11px] font-bold cursor-pointer flex items-center gap-1`}
                title="Login"
              >
                <User className="w-3.5 h-3.5" />
                <span>Login</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className={`p-2 rounded-xl ${currentTheme.secondaryButton} relative cursor-pointer`}
            >
              <ShoppingBag className="w-5 h-5" />
              {totalCartCount > 0 && (
                <span className={`absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full ${currentTheme.cartBadge} text-[10px] font-black flex items-center justify-center font-mono shadow-xs`}>
                  {totalCartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Middle: Live Search Bar */}
        <div className="w-full md:max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Rice, Dal, Ghee, Vegetables, Masala (அரிசி, நெய்...)"
            className={`w-full pl-10 pr-9 py-2.5 rounded-2xl bg-slate-100/80 hover:bg-slate-100 focus:bg-white border border-transparent ${currentTheme.ringFocus} text-xs font-medium focus:outline-hidden transition-all shadow-inner`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Right: Actions (Wishlist, Orders, Cart) */}
        <div className="hidden md:flex items-center gap-2.5">
          {/* Wishlist Toggle */}
          <button
            type="button"
            onClick={() => setShowWishlistOnly(!showWishlistOnly)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
              showWishlistOnly
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Heart className={`w-4 h-4 ${showWishlistOnly ? 'fill-rose-500' : ''}`} />
            <span>Wishlist ({wishlistIds.length})</span>
          </button>

          {/* My Orders Button */}
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'orders'
                ? currentTheme.secondaryButton
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Package className={`w-4 h-4 ${currentTheme.accentText}`} />
            <span>My Orders ({orders.length})</span>
          </button>

          {/* User Profile / Login Button */}
          {customer ? (
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`px-3 py-2 rounded-xl ${currentTheme.secondaryButton} text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5`}
              title="Customer Profile"
            >
              <User className="w-4 h-4" />
              <span>{customer.name ? customer.name.split(' ')[0] : 'Profile'}</span>
            </button>
          ) : (
            <button
              type="button"
              id="btn-desktop-login"
              onClick={onOpenLogin || onBackToDashboard}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
              title="Customer Login / Sign In"
            >
              <User className={`w-4 h-4 ${currentTheme.accentText}`} />
              <span>Login / Sign In</span>
            </button>
          )}

          {/* Cart Button */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className={`px-4 py-2 rounded-xl ${currentTheme.primaryButton} ${currentTheme.primaryButtonHover} text-white text-xs font-black shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-2 active:scale-95`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart</span>
            <span className="px-1.5 py-0.5 rounded-full bg-white/20 font-mono text-[11px]">
              {totalCartCount}
            </span>
            {totalCartAmount > 0 && (
              <span className="font-mono text-white/90">₹{totalCartAmount}</span>
            )}
          </button>
        </div>
      </div>

      {/* Top 5-Tab Bar for Quick Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-1.5 flex items-center justify-between gap-1 overflow-x-auto no-scrollbar">
        {[
          { id: 'home', label: 'Home (முகப்பு)', icon: '🏠' },
          { id: 'catalogue', label: 'Category & Brands (பிராண்டுகள்)', icon: '🏷️' },
          { id: 'orders', label: `Orders (${orders.length})`, icon: '📦' },
          { id: 'profile', label: 'Profile (சுயவிவரம்)', icon: '👤' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            id={`top-tab-${tab.id}`}
            onClick={() => setActiveTab(tab.id as ShoppingTabType)}
            className={`flex-1 min-w-[110px] sm:min-w-0 py-2 px-3 rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#E6007E] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: HOME STOREFRONT */}
      {activeTab === 'home' && (
        <div className="flex flex-col gap-4">
      {/* Categories Horizontal Scrollbar with Count Badges */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {SHOP_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          const count = categoryItemCounts[cat.id] || 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setShowWishlistOnly(false);
              }}
              className={`px-3.5 py-2 rounded-2xl border text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                isSelected
                  ? `${currentTheme.categoryActive} shadow-xs`
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="text-sm">{cat.emoji}</span>
              <span>{cat.name}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                  isSelected
                    ? 'bg-white/25 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Quick Filter Pills, Category View Mode & Sorting Strip */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Quick Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="font-bold text-slate-400 flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Filter:</span>
          </span>

          {[
            { id: 'all', label: 'All Items' },
            { id: 'festival', label: '🔥 Festive Specials' },
            { id: 'under99', label: '⚡ Under ₹99' },
            { id: 'daily', label: '🍚 Daily Essentials' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setQuickFilter(pill.id as any)}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                quickFilter === pill.id
                  ? currentTheme.filterActive
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* View Mode & Sorting Dropdown */}
        <div className="flex items-center gap-2 ml-auto flex-wrap">
          {/* Category-wise View Toggle (available when browsing all products) */}
          {selectedCategory === 'all' && !searchQuery.trim() && !showWishlistOnly && (
            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('by_category')}
                className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'by_category'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Group products by category"
              >
                <Layers className="w-3 h-3 text-[#E6007E]" />
                <span className="hidden sm:inline">Category-wise (பிரிவுகள்)</span>
                <span className="sm:hidden">Categories</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="View all products in single grid"
              >
                <LayoutGrid className="w-3 h-3 text-slate-600" />
                <span className="hidden sm:inline">All Grid</span>
                <span className="sm:hidden">Grid</span>
              </button>
            </div>
          )}

          {/* Sorting Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-bold flex items-center gap-1 text-[11px]">
              <SlidersHorizontal className="w-3 h-3" />
              <span>Sort:</span>
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-hidden focus:border-[#E6007E] cursor-pointer"
            >
              <option value="featured">Featured / Best Deals</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              <option value="discount">Highest Discount %</option>
            </select>
          </div>
        </div>
      </div>

      {/* Specific Category Header Strip */}
      {selectedCategory !== 'all' && activeCategoryObj && (
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-4 rounded-3xl flex items-center justify-between flex-wrap gap-3 shadow-sm border border-slate-700">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-white/10 text-2xl flex items-center justify-center">
              {activeCategoryObj.emoji}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black">{activeCategoryObj.name}</h3>
                <span className="text-[10px] font-bold bg-white/20 text-white px-2 py-0.5 rounded-full">
                  {filteredProducts.length} Items Available
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium">
                {activeCategoryObj.tamilName} • SS Super Market Direct
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
          >
            <span>← All Categories (அனைத்தும்)</span>
          </button>
        </div>
      )}

      {/* Main Products Grid or Category-Wise Display */}
      <div className="min-h-[400px]">
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-pink-50 text-3xl flex items-center justify-center mx-auto text-[#E6007E]">
              🔍
            </div>
            <h3 className="text-base font-black text-slate-800">
              No matching products found
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              We couldn't find items matching "{searchQuery}". Try searching for Rice, Ghee, Milk, or Pooja items.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setQuickFilter('all');
                setShowWishlistOnly(false);
              }}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : selectedCategory === 'all' && viewMode === 'by_category' && !searchQuery.trim() && !showWishlistOnly && quickFilter === 'all' ? (
          /* CATEGORY-WISE PRODUCT SEPARATION (பிரிவுகள் வாரியாக) */
          <div className="space-y-8">
            {SHOP_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => {
              const prodsInCat = filteredProducts.filter((p) => p.category === cat.id);
              if (prodsInCat.length === 0) return null;

              return (
                <section
                  key={cat.id}
                  className="bg-white/80 p-4 sm:p-6 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4"
                >
                  {/* Category Section Header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-xl shadow-2xs">
                        {cat.emoji}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base sm:text-lg font-black text-slate-900">
                            {cat.name}
                          </h3>
                          <span className={`text-[10px] font-bold ${currentTheme.badgeBg} px-2 py-0.5 rounded-full border`}>
                            {prodsInCat.length} Items
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium">
                          {cat.tamilName} • Fresh &amp; Best Price Guaranteed
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`text-xs font-bold ${currentTheme.accentText} ${currentTheme.secondaryButton} px-3 py-1.5 rounded-xl border flex items-center gap-1 transition-all cursor-pointer`}
                    >
                      <span>Explore {cat.name}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Products Grid for this category */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                    {prodsInCat.map((product) => {
                      const itemInCart = cartItems.find(
                        (it) => it.productId === product.id
                      );
                      const isWishlisted = wishlistIds.includes(product.id);

                      return (
                        <ProductCard
                          key={product.id}
                          product={product}
                          cartItem={itemInCart}
                          isWishlisted={isWishlisted}
                          themeId={themeId}
                          onAddToCart={handleAddToCart}
                          onUpdateQuantity={handleUpdateQuantity}
                          onToggleWishlist={handleToggleWishlist}
                          onQuickView={(p) => setQuickViewProduct(p)}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {/* Any items with non-standard/newly created categories */}
            {(() => {
              const uncategorizedProds = filteredProducts.filter(
                (p) => !SHOP_CATEGORIES.filter((c) => c.id !== 'all').some((c) => c.id === p.category)
              );
              if (uncategorizedProds.length === 0) return null;
              return (
                <section
                  key="other-new-additions"
                  className="bg-white/80 p-4 sm:p-6 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-10 h-10 rounded-2xl bg-amber-50 flex items-center justify-center text-xl shadow-2xs">
                        ✨
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base sm:text-lg font-black text-slate-900">
                            New Arrivals & Store Additions
                          </h3>
                          <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                            {uncategorizedProds.length} Items
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium">
                          புதிய பொருட்கள் • Freshly uploaded products
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                    {uncategorizedProds.map((product) => {
                      const itemInCart = cartItems.find((it) => it.productId === product.id);
                      const isWishlisted = wishlistIds.includes(product.id);
                      return (
                        <ProductCard
                          key={product.id}
                          product={product}
                          cartItem={itemInCart}
                          isWishlisted={isWishlisted}
                          themeId={themeId}
                          onAddToCart={handleAddToCart}
                          onUpdateQuantity={handleUpdateQuantity}
                          onToggleWishlist={handleToggleWishlist}
                          onQuickView={(p) => setQuickViewProduct(p)}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })()}
          </div>
        ) : (
          /* UNIFIED GRID FOR SEARCH, FILTER, OR EXPLICIT CATEGORY */
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {filteredProducts.map((product) => {
              const itemInCart = cartItems.find(
                (it) => it.productId === product.id
              );
              const isWishlisted = wishlistIds.includes(product.id);

              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartItem={itemInCart}
                  isWishlisted={isWishlisted}
                  themeId={themeId}
                  onAddToCart={handleAddToCart}
                  onUpdateQuantity={handleUpdateQuantity}
                  onToggleWishlist={handleToggleWishlist}
                  onQuickView={(p) => setQuickViewProduct(p)}
                />
              );
            })}
          </div>
        )}
      </div>
      </div>
      )}

      {/* TAB 2: CATALOGUE & BRANDS */}
      {activeTab === 'catalogue' && (
        <ShoppingCatalogueTab
          products={products}
          cartItems={cartItems}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
          onQuickView={(p) => setQuickViewProduct(p)}
          onToggleWishlist={handleToggleWishlist}
          wishlistIds={wishlistIds}
        />
      )}

      {/* TAB 3: ORDERS HISTORY */}
      {activeTab === 'orders' && (
        <ShoppingOrdersTab
          orders={orders}
          onReorder={handleReorder}
          onCancelOrder={handleCancelOrder}
          onStartScratch={onStartScratch}
          onBrowseProducts={() => setActiveTab('catalogue')}
        />
      )}

      {/* TAB 4: SELL - Hidden per user request */}

      {/* TAB 5: PROFILE & ADDRESS DETAILS */}
      {activeTab === 'profile' && (
        <ShoppingProfileTab
          customer={customer || null}
          onUpdateCustomer={(up) => onUpdateCustomer && onUpdateCustomer(up)}
          onOpenOrders={() => setActiveTab('orders')}
          onBackToDashboard={onBackToDashboard}
          onOpenLogin={onOpenLogin}
        />
      )}

      {/* Store Footer Bar */}
      <footer className="mt-8 pt-6 border-t border-slate-200 text-center text-xs text-slate-500 space-y-2">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs font-semibold text-slate-600">
          <span>SS Super Market • Valapady &amp; Online</span>
          <span>•</span>
          <a
            href="https://wa.me/917299399199"
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-600 hover:underline flex items-center gap-1 font-bold"
          >
            <span>WhatsApp Support (72993 99199)</span>
          </a>
          {onOpenAdmin && (
            <>
              <span>•</span>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-400 hover:text-indigo-700 border border-slate-200/80 inline-flex items-center justify-center transition-colors cursor-pointer"
                title="Admin Login Portal"
                aria-label="Admin Login Portal"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
        <p className="text-[11px] text-slate-400">
          © 2026 SS Super Market. All rights reserved. Express Home Delivery &amp; Fresh Guaranteed.
        </p>
      </footer>

      {/* Mobile Floating Cart Bar positioned cleanly above bottom nav */}
      {totalCartCount > 0 && (
        <div className="md:hidden fixed bottom-20 left-3 right-3 z-40 animate-fadeIn">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-[#E6007E] via-rose-600 to-pink-600 text-white shadow-xl flex items-center justify-between font-black text-xs cursor-pointer active:scale-98"
          >
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center font-mono text-[11px]">
                {totalCartCount}
              </span>
              <span>{totalCartCount === 1 ? '1 Item' : `${totalCartCount} Items`} in Cart</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm">₹{totalCartAmount}</span>
              <span className="bg-white text-[#E6007E] px-2.5 py-1 rounded-xl text-[11px]">
                View Cart →
              </span>
            </div>
          </button>
        </div>
      )}

      {/* Persistent Bottom 5-Tab Navigation Bar */}
      <ShoppingBottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        ordersCount={orders.length}
        themeId={themeId}
      />

      {/* Modals */}
      {quickViewProduct && (
        <ProductQuickViewModal
          product={quickViewProduct}
          cartItem={cartItems.find((it) => it.productId === quickViewProduct.id)}
          isWishlisted={wishlistIds.includes(quickViewProduct.id)}
          onClose={() => setQuickViewProduct(null)}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
          onToggleWishlist={handleToggleWishlist}
          onProductUpdated={(updated) => setQuickViewProduct(updated)}
        />
      )}

      {isCartOpen && (
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          cartItems={cartItems}
          onUpdateQuantity={handleUpdateQuantity}
          onClearCart={handleClearCart}
          onProceedToCheckout={handleProceedToCheckout}
          customerPoints={customer?.points || 0}
        />
      )}

      {isCheckoutOpen && (
        <CheckoutModal
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          cartItems={cartItems}
          cartSummary={cartSummary}
          customerPhone={customer?.whatsappNumber}
          customerName={customer?.name}
          customerAddress={customer?.address}
          customerArea={customer?.area}
          customerPincode={customer?.pincode}
          onOrderSuccess={handleOrderSuccess}
        />
      )}

      {confirmedOrder && (
        <OrderConfirmationModal
          order={confirmedOrder}
          onClose={() => setConfirmedOrder(null)}
          onStartScratch={onStartScratch}
          onViewAllOrders={() => setIsOrdersOpen(true)}
        />
      )}

      {isOrdersOpen && (
        <OrdersHistoryModal
          isOpen={isOrdersOpen}
          onClose={() => setIsOrdersOpen(false)}
          orders={orders}
          onReorder={handleReorder}
          onStartScratch={onStartScratch}
        />
      )}
    </div>
  );
};
