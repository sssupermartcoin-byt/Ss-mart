import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  ShopProduct,
  ShopOrder,
  ShopOrderStatus,
  StoreCoupon,
  ShopStoreConfig,
  ShopCategory,
  ProductVariant
} from '../types';
import { SHOP_CATEGORIES } from '../data/groceryProducts';
import {
  getStoredProducts,
  saveStoredProducts,
  addProduct,
  updateProduct,
  deleteProduct,
  toggleProductStock,
  resetProductsToDefault,
  getStoredOrders,
  updateOrderStatus,
  deleteOrder,
  openWhatsAppToCustomer,
  exportOrdersToCSV,
  getStoredCoupons,
  addCoupon,
  updateCoupon,
  deleteCoupon,
  getStoreConfig,
  saveStoreConfig
} from '../utils/shopEngine';
import {
  ShoppingBag,
  Package,
  PlusCircle,
  Search,
  Filter,
  Trash2,
  Edit2,
  CheckCircle2,
  Clock,
  Truck,
  IndianRupee,
  Phone,
  MessageCircle,
  Tag,
  Settings,
  CreditCard,
  QrCode,
  Banknote,
  Download,
  RotateCcw,
  Sparkles,
  ExternalLink,
  Printer,
  ChevronDown,
  AlertTriangle,
  Layers,
  X,
  Store,
  Flame,
  Check,
  Percent,
  Barcode,
  Calendar,
  Award,
  Image as ImageIcon,
  Upload,
  Camera,
  Lock,
  Video,
  ShieldCheck,
  Hash,
  Palette,
  Ruler
} from 'lucide-react';
import { BarcodeDisplay } from './shopping/BarcodeDisplay';
import { BarcodeScannerModal } from './common/BarcodeScannerModal';
import { ProductEditorModal } from './shopping/ProductEditorModal';
import { PaymentGatewayEditorModal } from './payment/PaymentGatewayEditorModal';
import { PaymentGatewayModal } from './payment/PaymentGatewayModal';
import {
  getPaymentGatewayConfig,
  savePaymentGatewayConfig,
  getDynamicPaymentQrUrl,
  PAYMENT_GATEWAY_CHANGE_EVENT
} from '../utils/paymentGateway';
import { PaymentGatewayConfig } from '../types';

interface AdminEcommerceManagerProps {
  onOpenLiveStore?: () => void;
}

export const AdminEcommerceManager: React.FC<AdminEcommerceManagerProps> = ({
  onOpenLiveStore
}) => {
  // Sub-tabs in Seller Central
  const [activeSubTab, setActiveSubTab] = useState<'products' | 'orders' | 'coupons' | 'settings' | 'payment'>('products');

  // State
  const [products, setProducts] = useState<ShopProduct[]>(() => getStoredProducts());
  const [orders, setOrders] = useState<ShopOrder[]>(() => getStoredOrders());
  const [coupons, setCoupons] = useState<StoreCoupon[]>(() => getStoredCoupons());
  const [storeConfig, setStoreConfig] = useState<ShopStoreConfig>(() => getStoreConfig());
  const [gatewayConfig, setGatewayConfig] = useState<PaymentGatewayConfig>(() => getPaymentGatewayConfig());
  const [isPaymentEditorModalOpen, setIsPaymentEditorModalOpen] = useState(false);
  const [isPaymentSimulatorOpen, setIsPaymentSimulatorOpen] = useState(false);

  // Sync gateway configuration
  useEffect(() => {
    const handleConfigChange = (e: any) => {
      setGatewayConfig(e.detail || getPaymentGatewayConfig());
    };
    window.addEventListener(PAYMENT_GATEWAY_CHANGE_EVENT, handleConfigChange);
    return () => window.removeEventListener(PAYMENT_GATEWAY_CHANGE_EVENT, handleConfigChange);
  }, []);

  // Products filters
  const [productSearch, setProductSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ShopCategory>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'out_of_stock' | 'festival' | 'expiring_soon' | 'bulk_deals'>('all');

  // Orders filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | ShopOrderStatus>('all');

  // Modals state
  const [editingProduct, setEditingProduct] = useState<ShopProduct | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [viewingOrderInvoice, setViewingOrderInvoice] = useState<ShopOrder | null>(null);
  const [isAddingCoupon, setIsAddingCoupon] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<StoreCoupon | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2800);
  };

  const refreshAll = () => {
    setProducts(getStoredProducts());
    setOrders(getStoredOrders());
    setCoupons(getStoredCoupons());
    setStoreConfig(getStoreConfig());
  };

  useEffect(() => {
    const handleProductsChanged = () => {
      setProducts(getStoredProducts());
    };
    window.addEventListener('ss_shop_products_changed', handleProductsChanged);
    return () => window.removeEventListener('ss_shop_products_changed', handleProductsChanged);
  }, []);

  // Metrics calculations
  const totalRevenue = useMemo(() => {
    return orders
      .filter((o) => o.orderStatus !== 'cancelled')
      .reduce((acc, o) => acc + (o.totalAmount || 0), 0);
  }, [orders]);

  const pendingOrdersCount = useMemo(() => {
    return orders.filter((o) => o.orderStatus === 'confirmed' || o.orderStatus === 'packed').length;
  }, [orders]);

  const outOfStockCount = useMemo(() => {
    return products.filter((p) => p.variants.every((v) => !v.inStock)).length;
  }, [products]);

  // Count products by category for category-wise tabs in seller central
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: products.length };
    for (const p of products) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [products]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const q = productSearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.tamilName.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.warranty && p.warranty.toLowerCase().includes(q)) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.batchNumber && p.batchNumber.toLowerCase().includes(q)) ||
        p.variants.some((v) =>
          (v.size && v.size.toLowerCase().includes(q)) ||
          (v.color && v.color.toLowerCase().includes(q)) ||
          (v.sku && v.sku.toLowerCase().includes(q))
        );

      const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;

      let matchesStock = true;
      if (stockFilter === 'in_stock') {
        matchesStock = p.variants.some((v) => v.inStock);
      } else if (stockFilter === 'out_of_stock') {
        matchesStock = p.variants.every((v) => !v.inStock);
      } else if (stockFilter === 'festival') {
        matchesStock = !!p.isFestivalSpecial;
      } else if (stockFilter === 'expiring_soon') {
        if (!p.expiryDate) {
          matchesStock = false;
        } else {
          const diffDays = Math.ceil((new Date(p.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          matchesStock = diffDays <= 45;
        }
      } else if (stockFilter === 'bulk_deals') {
        matchesStock = p.variants.some((v) => !!v.bulkPrice);
      }

      return matchesSearch && matchesCat && matchesStock;
    });
  }, [products, productSearch, selectedCategory, stockFilter]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const q = orderSearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        (o.scratchEligibleBillNo && o.scratchEligibleBillNo.toLowerCase().includes(q));

      const matchesStatus = orderStatusFilter === 'all' || o.orderStatus === orderStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  // Handlers
  const handleToggleStock = (productId: string, variantId?: string) => {
    toggleProductStock(productId, variantId);
    setProducts(getStoredProducts());
    showToast('Product stock status updated');
  };

  const handleDeleteProduct = (p: ShopProduct) => {
    if (confirm(`Delete "${p.name}" from store catalog?`)) {
      deleteProduct(p.id);
      setProducts(getStoredProducts());
      showToast('Product removed from catalog');
    }
  };

  const handleResetCatalog = () => {
    if (confirm('Reset entire catalog to factory default products? Custom products will be overwritten.')) {
      resetProductsToDefault();
      setProducts(getStoredProducts());
      showToast('Catalog reset to default items');
    }
  };

  const handleUpdateOrderStatus = (orderId: string, status: ShopOrderStatus) => {
    updateOrderStatus(orderId, status);
    setOrders(getStoredOrders());
    showToast(`Order #${orderId} marked as ${status.toUpperCase()}`);
  };

  const handleDeleteOrder = (orderId: string) => {
    if (confirm(`Are you sure you want to delete order #${orderId}?`)) {
      deleteOrder(orderId);
      setOrders(getStoredOrders());
      showToast(`Order #${orderId} deleted`);
    }
  };

  const handleSaveStoreConfig = (updates: Partial<ShopStoreConfig>) => {
    const updated = saveStoreConfig(updates);
    setStoreConfig(updated);
    showToast('Store settings saved successfully');
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Seller Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-[2rem] p-5 sm:p-7 border border-indigo-900/40 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-fuchsia-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 flex items-center gap-1">
                <Store className="w-3 h-3" /> SS Mart Seller Central
              </span>
              <span className="text-xs text-indigo-200 font-semibold">
                Store ID: <span className="text-white font-bold">SS-MART-TN-01</span>
              </span>
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {storeConfig.isStoreOpen ? 'Store Online (Live)' : 'Store Paused'}
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
              SS Super Market E-Commerce Merchant Hub
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              ஆன்லைன் ஸ்டோர் பொருட்கள், விலை, ஸ்டாக், வாடிக்கையாளர் ஆர்டர்கள், கூப்பன்கள் & டெலிவரி அமைப்புகளை ஒரே இடத்தில் நிர்வகிக்கவும்.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {onOpenLiveStore && (
              <button
                type="button"
                id="btn-seller-preview-store"
                onClick={onOpenLiveStore}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold shadow-md transition-all cursor-pointer"
              >
                <ExternalLink className="w-4 h-4 text-fuchsia-600" />
                <span>View Live Store</span>
              </button>
            )}

            <button
              type="button"
              id="btn-seller-add-product"
              onClick={() => {
                setEditingProduct(null);
                setIsAddingProduct(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 text-white text-xs font-black shadow-md shadow-emerald-900/20 transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Add Product</span>
            </button>
          </div>
        </div>
      </div>

      {/* Seller KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white p-5 rounded-[1.75rem] border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Online Store Sales</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900">₹{totalRevenue.toLocaleString()}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{orders.length} total customer orders</p>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-5 rounded-[1.75rem] border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Pending Fulfillment</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-amber-600">{pendingOrdersCount}</h3>
            <p className="text-xs text-slate-500 mt-0.5">Orders ready to pack & dispatch</p>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-5 rounded-[1.75rem] border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Catalog Products</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900">{products.length}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {outOfStockCount > 0 ? (
                <span className="text-rose-600 font-bold">{outOfStockCount} Out of Stock</span>
              ) : (
                <span className="text-emerald-600 font-bold">All items in stock</span>
              )}
            </p>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-5 rounded-[1.75rem] border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Active Coupons</span>
            <div className="w-8 h-8 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900">
              {coupons.filter((c) => c.isActive !== false).length}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Promotions driving conversions</p>
          </div>
        </div>
      </div>

      {/* Seller Central Navigation Tabs */}
      <div className="bg-white p-2 rounded-[1.5rem] border border-slate-200 shadow-xs flex flex-wrap gap-2">
        <button
          type="button"
          id="tab-seller-products"
          onClick={() => setActiveSubTab('products')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'products'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-200'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Products & Inventory ({products.length})</span>
        </button>

        <button
          type="button"
          id="tab-seller-orders"
          onClick={() => setActiveSubTab('orders')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'orders'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-200'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Customer Orders ({orders.length})</span>
          {pendingOrdersCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-950 font-black">
              {pendingOrdersCount}
            </span>
          )}
        </button>

        <button
          type="button"
          id="tab-seller-coupons"
          onClick={() => setActiveSubTab('coupons')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'coupons'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-200'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span>Coupons & Offers ({coupons.length})</span>
        </button>

        <button
          type="button"
          id="tab-seller-settings"
          onClick={() => setActiveSubTab('settings')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'settings'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-200'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Delivery & Store Rules</span>
        </button>

        <button
          type="button"
          id="tab-seller-payment"
          onClick={() => setActiveSubTab('payment')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'payment'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-200'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-4 h-4 text-blue-500" />
          <span>Payment Gateway (கட்டணம்)</span>
          {gatewayConfig.testMode && (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
          )}
        </button>
      </div>

      {/* ======================================================== */}
      {/* SUBTAB 1: PRODUCTS & INVENTORY MANAGER (AMAZON SELLER)   */}
      {/* ======================================================== */}
      {activeSubTab === 'products' && (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-xs p-5 sm:p-7 space-y-5">
          {/* Category-Wise Navigation Strip for Seller Central */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-600" />
                <span>Filter by Category (பிரிவுகள் வாரியாக):</span>
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                {SHOP_CATEGORIES.length} Categories Active
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {SHOP_CATEGORIES.map((cat) => {
                const count = categoryCounts[cat.id] || 0;
                const isSelected = selectedCategory === cat.id;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 border ${
                      isSelected
                        ? 'bg-emerald-600 border-emerald-700 text-white shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{cat.emoji}</span>
                    <span>{cat.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                id="input-seller-search-products"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search name, தமிழ் பெயர், brand, barcode, batch #..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
              />
              {productSearch && (
                <button
                  type="button"
                  onClick={() => setProductSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Stock & Freshness Filter Pills */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0 overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All Items' },
                  { id: 'in_stock', label: 'In Stock' },
                  { id: 'out_of_stock', label: 'Out of Stock' },
                  { id: 'bulk_deals', label: 'Bulk Wholesale 🏷️' },
                  { id: 'expiring_soon', label: 'Expiring Soon ⏳' },
                  { id: 'festival', label: 'Festival 🪔' }
                ] as const
              ).map((flt) => (
                <button
                  key={flt.id}
                  type="button"
                  onClick={() => setStockFilter(flt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    stockFilter === flt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {flt.label}
                </button>
              ))}
            </div>

            {/* Reset Defaults button */}
            <button
              type="button"
              onClick={handleResetCatalog}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors cursor-pointer shrink-0"
              title="Reset products to default"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          </div>

          {/* Results Summary & Add Product Bar */}
          <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-3">
            <span>
              Showing <strong className="text-slate-900">{filteredProducts.length}</strong> of{' '}
              {products.length} products
            </span>
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setIsAddingProduct(true);
              }}
              className="text-emerald-700 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add New Item (புதிய பொருள்)</span>
            </button>
          </div>

          {/* Products Table (SS Mart Seller Catalog) */}
          {filteredProducts.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <Package className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-bold text-slate-600">No products found matching filters.</p>
              <button
                type="button"
                onClick={() => {
                  setProductSearch('');
                  setSelectedCategory('all');
                  setStockFilter('all');
                }}
                className="text-xs text-emerald-600 font-bold hover:underline"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[10px] font-black border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Item & Info</th>
                    <th className="py-3 px-3">Category & Barcode</th>
                    <th className="py-3 px-3">Brand & Unit</th>
                    <th className="py-3 px-4">Variants & Pricing (Single vs Bulk)</th>
                    <th className="py-3 px-3">Expiry & Batch</th>
                    <th className="py-3 px-3 text-center">Stock & Points</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredProducts.map((p) => {
                    const allInStock = p.variants.every((v) => v.inStock);
                    const someInStock = p.variants.some((v) => v.inStock);

                    // Expiry check
                    const expiryDays = p.expiryDate
                      ? Math.ceil((new Date(p.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                      : null;

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Item & Info */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 border border-slate-200 overflow-hidden">
                              <img
                                src={p.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80'}
                                alt={p.name}
                                className="w-full h-full object-cover rounded-xl"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
                                }}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-900 text-sm truncate max-w-[200px]">
                                  {p.name}
                                </span>
                                {p.isFestivalSpecial && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                                    🪔 POOJA
                                  </span>
                                )}
                                {p.badge && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-pink-100 text-pink-700">
                                    {p.badge}
                                  </span>
                                )}
                                {p.hasFlashSale && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-rose-100 text-rose-700">
                                    ⚡ FLASH SALE
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate">{p.tamilName}</p>
                              {p.description && (
                                <p className="text-[10px] text-slate-400 truncate max-w-xs">
                                  {p.description}
                                </p>
                              )}
                              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                <span className="text-[10px] text-slate-400 font-mono">ID: {p.id}</span>
                                {p.sku && (
                                  <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 font-mono text-[9px] font-bold border border-slate-200">
                                    SKU: {p.sku}
                                  </span>
                                )}
                                {p.warranty && (
                                  <span className="px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 text-[9px] font-bold flex items-center gap-0.5 border border-blue-200">
                                    <ShieldCheck className="w-2.5 h-2.5" />
                                    <span>{p.warranty}</span>
                                  </span>
                                )}
                                {p.videoUrl && (
                                  <a
                                    href={p.videoUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-1.5 py-0.2 rounded bg-purple-50 hover:bg-purple-100 text-purple-700 text-[9px] font-bold flex items-center gap-0.5 border border-purple-200 cursor-pointer"
                                    title="Watch Product Video"
                                  >
                                    <Video className="w-2.5 h-2.5 text-purple-600" />
                                    <span>Video</span>
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Category & Barcode */}
                        <td className="py-3 px-3 text-slate-600">
                          <span className="px-2 py-1 rounded-lg bg-slate-100 text-[11px] font-bold block w-fit">
                            {p.category.replace('_', ' ')}
                          </span>
                          {p.barcode && (
                            <div className="mt-1">
                              <BarcodeDisplay code={p.barcode} compact />
                            </div>
                          )}
                        </td>

                        {/* Brand & Unit */}
                        <td className="py-3 px-3 text-slate-700">
                          <div className="font-bold">{p.brand}</div>
                          <div className="text-[11px] text-slate-500">{p.unit}</div>
                        </td>

                        {/* Variants & Pricing (Single vs Bulk Wholesale) */}
                        <td className="py-3 px-4">
                          <div className="space-y-1.5">
                            {p.variants.map((v) => {
                              const discountPercent = Math.round(((v.mrp - v.price) / v.mrp) * 100);
                              const costPrice = v.purchasePrice ?? p.purchasePrice;
                              const profit = costPrice !== undefined ? v.price - costPrice : undefined;

                              return (
                                <div
                                  key={v.id}
                                  className="p-1.5 rounded-lg border border-slate-200/80 bg-slate-50 text-[11px] space-y-1"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div>
                                      <span className="font-bold text-slate-800">{v.label}</span>
                                      {(v.size || v.color) && (
                                        <div className="flex items-center gap-1 text-[9px] mt-0.5">
                                          {v.size && (
                                            <span className="px-1 py-0.2 rounded bg-slate-200 text-slate-800 font-bold">
                                              Size: {v.size}
                                            </span>
                                          )}
                                          {v.color && (
                                            <span className="px-1 py-0.2 rounded bg-amber-100 text-amber-900 font-bold">
                                              Color: {v.color}
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-black text-slate-900 font-mono">₹{v.price}</span>
                                      <span className="line-through text-slate-400 text-[10px] font-mono">₹{v.mrp}</span>
                                      {discountPercent > 0 && (
                                        <span className="text-[9px] font-bold text-rose-600 bg-rose-50 px-1 rounded">
                                          {discountPercent}% OFF
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleToggleStock(p.id, v.id)}
                                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded cursor-pointer ${
                                          v.inStock
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-rose-100 text-rose-800'
                                        }`}
                                        title="Toggle variant stock"
                                      >
                                        {v.inStock ? 'In Stock' : 'Out'}
                                      </button>
                                    </div>
                                  </div>

                                  {/* Secret Purchase Price (Cost - HIDDEN from customers, visible to Admin) */}
                                  {costPrice !== undefined && (
                                    <div className="text-[9px] text-purple-900 bg-purple-50/80 border border-purple-200/80 px-1.5 py-0.5 rounded flex items-center justify-between">
                                      <span className="flex items-center gap-1 font-bold">
                                        <Lock className="w-2.5 h-2.5 text-purple-600" />
                                        <span>Cost (Hidden): ₹{costPrice}</span>
                                      </span>
                                      {profit !== undefined && (
                                        <span className={`font-bold font-mono ${profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                          {profit >= 0 ? `+₹${profit} profit` : `-₹${Math.abs(profit)} loss`}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {/* Bulk wholesale pricing tier */}
                                  {(v.bulkPrice || p.bulkPrice) && (
                                    <div className="text-[10px] text-amber-800 font-semibold bg-amber-100/60 px-1.5 py-0.5 rounded flex items-center justify-between">
                                      <span>Bulk ({v.bulkMinQty || p.bulkMinQty || 3}+ pcs):</span>
                                      <span className="font-bold font-mono">₹{v.bulkPrice || p.bulkPrice}/pc</span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </td>

                        {/* Expiry & Batch */}
                        <td className="py-3 px-3 text-slate-700">
                          {p.batchNumber && (
                            <div className="text-[10px] font-mono font-semibold text-slate-600">
                              Batch: {p.batchNumber}
                            </div>
                          )}
                          {p.expiryDate ? (
                            <div className="mt-1">
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                  expiryDays !== null && expiryDays <= 0
                                    ? 'bg-rose-100 text-rose-800'
                                    : expiryDays !== null && expiryDays <= 30
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                <Calendar className="w-3 h-3" />
                                <span>{p.expiryDate}</span>
                              </span>
                              {expiryDays !== null && (
                                <span className="block text-[9px] text-slate-500 mt-0.5">
                                  {expiryDays > 0 ? `${expiryDays} days left` : 'Expired'}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-400">No Expiry Set</span>
                          )}
                        </td>

                        {/* Stock & Points */}
                        <td className="py-3 px-3 text-center space-y-1">
                          <button
                            type="button"
                            onClick={() => handleToggleStock(p.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                              allInStock
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : someInStock
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                            title="Click to toggle in-stock status"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                allInStock ? 'bg-emerald-500' : someInStock ? 'bg-amber-500' : 'bg-rose-500'
                              }`}
                            />
                            {allInStock ? 'In Stock' : someInStock ? 'Partial' : 'Out of Stock'}
                          </button>

                          {p.walletPoints ? (
                            <div className="text-[10px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200/60">
                              🪙 +{p.walletPoints} Pts
                            </div>
                          ) : null}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingProduct(p)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                              title="Edit product"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* SUBTAB 2: ORDERS FULFILLMENT & TRACKER                   */}
      {/* ======================================================== */}
      {activeSubTab === 'orders' && (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-xs p-5 sm:p-7 space-y-5">
          {/* Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                id="input-seller-search-orders"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search Order ID, Customer Name, Mobile, Scratch Bill #..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
              />
            </div>

            {/* Status Filter */}
            <select
              id="select-seller-order-status"
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value as any)}
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Orders ({orders.length})</option>
              <option value="confirmed">Confirmed / New</option>
              <option value="packed">Packed & Ready</option>
              <option value="out_for_delivery">Out for Delivery 🚚</option>
              <option value="delivered">Delivered ✅</option>
              <option value="cancelled">Cancelled ❌</option>
            </select>

            {/* Export Orders CSV */}
            <button
              type="button"
              id="btn-seller-export-orders"
              onClick={() => exportOrdersToCSV(orders)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          {/* Orders List */}
          {filteredOrders.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <ShoppingBag className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-bold text-slate-600">No customer orders matching search or status.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const statusColors: Record<ShopOrderStatus, { bg: string; text: string; border: string }> = {
                  pending: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
                  confirmed: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
                  processing: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
                  packed: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
                  out_for_delivery: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
                  delivered: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
                  cancelled: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' }
                };

                const currentStyle = statusColors[order.orderStatus] || statusColors.confirmed;

                return (
                  <div
                    key={order.id}
                    className="p-5 rounded-2xl border border-slate-200 hover:border-slate-300 transition-all bg-white shadow-xs space-y-4"
                  >
                    {/* Top Row: Order ID, Status, Date */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-slate-900 text-sm">{order.id}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border uppercase tracking-wider ${currentStyle.bg} ${currentStyle.text} ${currentStyle.border}`}
                        >
                          {order.orderStatus.replace(/_/g, ' ')}
                        </span>
                        {order.scratchEligibleBillNo && (
                          <span className="px-2 py-0.5 rounded-lg bg-pink-50 text-[#E6007E] border border-pink-200 text-[10px] font-black">
                            🎁 Scratch Bill: {order.scratchEligibleBillNo}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date(order.createdAt).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'short'
                        })}
                      </span>
                    </div>

                    {/* Middle Row: Customer Info & Address */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      {/* Customer Info */}
                      <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Customer
                        </span>
                        <p className="font-bold text-slate-900 text-sm">{order.customerName}</p>
                        <p className="text-slate-600 font-mono">+91 {order.customerPhone}</p>
                        <p className="text-[11px] text-slate-500">Slot: {order.deliverySlot}</p>
                      </div>

                      {/* Delivery Address */}
                      <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Delivery Address
                        </span>
                        <p className="font-medium text-slate-800 leading-snug">
                          {order.address.doorAndStreet}, {order.address.areaLandmark}
                        </p>
                        <p className="text-slate-600">
                          {order.address.city} - {order.address.pincode}
                        </p>
                      </div>

                      {/* Payment & Bill Summary */}
                      <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Payment & Total
                        </span>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">Total Bill:</span>
                          <span className="font-black text-slate-900 text-base">₹{order.totalAmount}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Mode:</span>
                          <span className="font-bold text-slate-700">
                            {order.paymentMethod === 'cod'
                              ? 'Cash on Delivery'
                              : order.paymentMethod === 'upi_qr'
                              ? 'UPI / Online'
                              : 'Wallet Points'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Items:</span>
                          <span className="font-bold text-slate-700">{order.itemCount} items</span>
                        </div>
                      </div>
                    </div>

                    {/* Order Items List */}
                    <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                      <div className="text-[11px] font-bold text-slate-600 mb-2">Order Items:</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {order.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-slate-100"
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span>{item.iconEmoji}</span>
                              <span className="font-semibold text-slate-800 truncate">
                                {item.productName} ({item.variantLabel})
                              </span>
                            </div>
                            <span className="font-black text-slate-900 shrink-0 ml-2">
                              x{item.quantity} = ₹{item.total}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Action Controls */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                      {/* Status Pipeline Buttons */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-500 mr-1">Update Status:</span>
                        {(
                          [
                            { id: 'pending', label: 'Pending' },
                            { id: 'processing', label: 'Processing' },
                            { id: 'confirmed', label: 'Confirmed' },
                            { id: 'packed', label: 'Packed' },
                            { id: 'out_for_delivery', label: 'Out 🚚' },
                            { id: 'delivered', label: 'Delivered ✅' },
                            { id: 'cancelled', label: 'Cancel' }
                          ] as const
                        ).map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => handleUpdateOrderStatus(order.id, st.id)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              order.orderStatus === st.id
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>

                      {/* WhatsApp & Print Actions */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openWhatsAppToCustomer(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer"
                          title="Send Dispatch WhatsApp Update to customer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp Dispatch</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setViewingOrderInvoice(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                          title="Print / View Invoice"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Invoice</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order.id)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete Order Record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* SUBTAB 3: COUPONS & PROMOTIONAL OFFERS                   */}
      {/* ======================================================== */}
      {activeSubTab === 'coupons' && (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-xs p-5 sm:p-7 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-slate-900">Store Promo Coupons & Offers</h3>
              <p className="text-xs text-slate-500">
                வாடிக்கையாளர்களுக்கு தள்ளுபடி கூப்பன்களை உருவாக்கவும் மற்றும் இயக்கவும்.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingCoupon(null);
                setIsAddingCoupon(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Create Coupon</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {coupons.map((c) => {
              const isActive = c.isActive !== false;
              return (
                <div
                  key={c.code}
                  className={`p-4 rounded-2xl border transition-all ${
                    isActive ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-50 border-slate-200 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono font-black text-sm px-2.5 py-1 rounded-lg bg-pink-50 border border-pink-200 text-[#E6007E]">
                      {c.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        updateCoupon(c.code, { isActive: !isActive });
                        setCoupons(getStoredCoupons());
                        showToast(`Coupon ${c.code} ${!isActive ? 'activated' : 'paused'}`);
                      }}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer ${
                        isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isActive ? 'Active' : 'Paused'}
                    </button>
                  </div>

                  <p className="text-xs font-bold text-slate-800">{c.label}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{c.tamilLabel}</p>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <div>
                      Min Order: <strong className="text-slate-900">₹{c.minOrder}</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Delete coupon ${c.code}?`)) {
                            deleteCoupon(c.code);
                            setCoupons(getStoredCoupons());
                            showToast(`Coupon ${c.code} deleted`);
                          }
                        }}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Delete coupon"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUBTAB 4: DELIVERY RULES & STORE CONFIGURATION           */}
      {/* ======================================================== */}
      {activeSubTab === 'settings' && (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-xs p-5 sm:p-7 space-y-6">
          <div>
            <h3 className="text-base font-black text-slate-900">E-Commerce Store & Delivery Rules</h3>
            <p className="text-xs text-slate-500">
              டெலிவரி கட்டணம், இலவச டெலிவரி வரம்பு, வாட்ஸ்அப் ஹெல்ப்லைன் போன்றவற்றை உள்ளமைக்கவும்.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Free Delivery Threshold */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Free Delivery Order Minimum (₹)
              </label>
              <input
                type="number"
                value={storeConfig.freeDeliveryThreshold}
                onChange={(e) =>
                  handleSaveStoreConfig({ freeDeliveryThreshold: Number(e.target.value) || 0 })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900"
              />
              <p className="text-[11px] text-slate-400">
                Orders above this amount will get Free Delivery for customers.
              </p>
            </div>

            {/* Standard Delivery Fee */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Standard Delivery Charge (₹)
              </label>
              <input
                type="number"
                value={storeConfig.standardDeliveryFee}
                onChange={(e) =>
                  handleSaveStoreConfig({ standardDeliveryFee: Number(e.target.value) || 0 })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900"
              />
              <p className="text-[11px] text-slate-400">
                Charge applied when cart total is below the free delivery minimum.
              </p>
            </div>

            {/* Store WhatsApp Helpline */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Store Order WhatsApp Number (10 Digits)
              </label>
              <input
                type="text"
                value={storeConfig.whatsappHelpline}
                onChange={(e) => handleSaveStoreConfig({ whatsappHelpline: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900"
              />
              <p className="text-[11px] text-slate-400">
                Customer orders will be routed to this WhatsApp number (default: 7299399199).
              </p>
            </div>

            {/* 2-Hour Express Delivery Toggle */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">2-Hour Express Delivery</label>
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="twoHourExpressCheckbox"
                  checked={storeConfig.twoHourExpressEnabled}
                  onChange={(e) =>
                    handleSaveStoreConfig({ twoHourExpressEnabled: e.target.checked })
                  }
                  className="w-4 h-4 text-emerald-600 rounded"
                />
                <label htmlFor="twoHourExpressCheckbox" className="text-xs font-semibold text-slate-700">
                  Offer 120-minute rapid delivery to local customers
                </label>
              </div>
            </div>

            {/* Store Online Toggle */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">Online Store Operational Status</label>
              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="storeOpenCheckbox"
                  checked={storeConfig.isStoreOpen}
                  onChange={(e) => handleSaveStoreConfig({ isStoreOpen: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
                <label htmlFor="storeOpenCheckbox" className="text-xs font-semibold text-slate-700">
                  Accepting new orders online (கடை தற்போது இயங்குகிறது)
                </label>
              </div>
            </div>

            {/* Announcement Banner */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">
                Store Announcement Banner Text
              </label>
              <input
                type="text"
                value={storeConfig.announcementText}
                onChange={(e) => handleSaveStoreConfig({ announcementText: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900"
              />
              <p className="text-[11px] text-slate-400">
                Top ticker announcement displayed to customers browsing the online store.
              </p>
            </div>
          </div>

          {/* Quick Payment Gateway Banner in Settings */}
          <div className="pt-4 border-t border-slate-200/80">
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black shadow-xs">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900">
                    Payment Gateway &amp; Merchant UPI Integration
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Active VPA: <strong className="font-mono text-blue-700">{gatewayConfig.upiId}</strong> ({gatewayConfig.merchantName})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentSimulatorOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs border border-slate-200 transition-colors cursor-pointer"
                >
                  Test Checkout
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaymentEditorModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Payment Gateway</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUBTAB 5: PAYMENT GATEWAY (FULL CONFIGURATION VIEW)       */}
      {/* ======================================================== */}
      {activeSubTab === 'payment' && (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-xs p-5 sm:p-8 space-y-6 animate-fadeIn">
          {/* Top Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base font-black text-slate-900">
                  Payment Gateway &amp; Merchant UPI Hub
                </h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                  Google Pay &amp; QR
                </span>
                {gatewayConfig.testMode ? (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                    TEST SIMULATION MODE
                  </span>
                ) : (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                    LIVE GATEWAY
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                கட்டண நுழைவாயில்: கூகுள் பே, UPI QR கோடு, மற்றும் வங்கி அமைப்புகளை நிர்வகிக்கவும்.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsPaymentSimulatorOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Simulate Customer Pay</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPaymentEditorModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Gateway Settings</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200">
              <span className="text-[10px] uppercase font-bold text-blue-700">Primary Merchant VPA</span>
              <p className="text-sm font-mono font-black text-slate-900 truncate mt-1">
                {gatewayConfig.upiId}
              </p>
              <span className="text-[11px] text-blue-600 font-medium">NPCI / Axis Bank Switch</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-500">Merchant Business Name</span>
              <p className="text-sm font-black text-slate-900 truncate mt-1">
                {gatewayConfig.merchantName}
              </p>
              <span className="text-[11px] text-slate-500 font-medium">Printed on Statements</span>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">
              <span className="text-[10px] uppercase font-bold text-emerald-700">Active Methods</span>
              <p className="text-sm font-black text-emerald-950 mt-1">
                {[
                  gatewayConfig.isGpayEnabled && 'GPay',
                  gatewayConfig.isUpiQrEnabled && 'UPI QR',
                  gatewayConfig.isCashEnabled && 'COD',
                  gatewayConfig.isCardEnabled && 'Cards'
                ].filter(Boolean).join(', ')}
              </p>
              <span className="text-[11px] text-emerald-700 font-medium">Checkout Toggles</span>
            </div>

            <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200">
              <span className="text-[10px] uppercase font-bold text-purple-700">QR Generation</span>
              <p className="text-sm font-black text-purple-950 mt-1 capitalize">
                {gatewayConfig.qrCodeStyle === 'custom_image' ? 'Static Standee QR' : 'Dynamic Amount QR'}
              </p>
              <span className="text-[11px] text-purple-600 font-medium">Auto-Calculates Payable</span>
            </div>
          </div>

          {/* Interactive Showcase & Method Switches */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Payment Methods Switchboard */}
            <div className="lg:col-span-8 space-y-4">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Store Checkout Payment Methods
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* GPay Switch */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-xs">
                      G
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Google Pay 1-Tap</span>
                      <span className="text-[10px] text-slate-500">Android &amp; iOS deep link</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={gatewayConfig.isGpayEnabled}
                    onChange={(e) => {
                      const updated = savePaymentGatewayConfig({ isGpayEnabled: e.target.checked });
                      setGatewayConfig(updated);
                    }}
                    className="w-4 h-4 text-blue-600 rounded cursor-pointer accent-blue-600"
                  />
                </div>

                {/* UPI QR Switch */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center">
                      <QrCode className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">UPI QR Scanner</span>
                      <span className="text-[10px] text-slate-500">PhonePe, Paytm, BHIM</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={gatewayConfig.isUpiQrEnabled}
                    onChange={(e) => {
                      const updated = savePaymentGatewayConfig({ isUpiQrEnabled: e.target.checked });
                      setGatewayConfig(updated);
                    }}
                    className="w-4 h-4 text-purple-600 rounded cursor-pointer accent-purple-600"
                  />
                </div>

                {/* Cash Switch */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                      <Banknote className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Cash on Delivery (COD)</span>
                      <span className="text-[10px] text-slate-500">Cash desk / Home delivery</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={gatewayConfig.isCashEnabled}
                    onChange={(e) => {
                      const updated = savePaymentGatewayConfig({ isCashEnabled: e.target.checked });
                      setGatewayConfig(updated);
                    }}
                    className="w-4 h-4 text-emerald-600 rounded cursor-pointer accent-emerald-600"
                  />
                </div>

                {/* Card Switch */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Card / POS EDC</span>
                      <span className="text-[10px] text-slate-500">Credit / Debit / Net Banking</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={gatewayConfig.isCardEnabled}
                    onChange={(e) => {
                      const updated = savePaymentGatewayConfig({ isCardEnabled: e.target.checked });
                      setGatewayConfig(updated);
                    }}
                    className="w-4 h-4 text-indigo-600 rounded cursor-pointer accent-indigo-600"
                  />
                </div>
              </div>

              {/* Bank Details Strip */}
              {gatewayConfig.bankName && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <span className="text-xs font-bold text-slate-800 block">
                    Registered Bank Account for Direct B2B / NEFT
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Bank:</span>
                      <strong>{gatewayConfig.bankName}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Account No:</span>
                      <strong>{gatewayConfig.bankAccountNumber}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">IFSC:</span>
                      <strong>{gatewayConfig.bankIfsc}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Beneficiary:</span>
                      <strong className="truncate block">{gatewayConfig.accountHolderName}</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Live QR Code Card */}
            <div className="lg:col-span-4 bg-slate-900 text-white p-5 rounded-3xl text-center space-y-3 shadow-lg">
              <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider block">
                Store Live QR Preview
              </span>

              <div className="inline-block p-3 rounded-2xl bg-white border-2 border-slate-700 shadow-md">
                <img
                  src={getDynamicPaymentQrUrl(500, 'DEMO-88', 'Demo Payment', gatewayConfig)}
                  alt="Store Payment QR"
                  className="w-40 h-40 object-contain rounded-lg mx-auto"
                />
                <span className="text-[11px] font-mono font-black text-slate-900 block mt-1">
                  ₹500.00
                </span>
              </div>

              <div className="text-xs text-slate-300">
                <strong>{gatewayConfig.merchantName}</strong>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                  {gatewayConfig.upiId}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsPaymentEditorModalOpen(true)}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Configure Credentials</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: ADD / EDIT PRODUCT (AMAZON SELLER PRODUCT EDITOR) */}
      {/* ======================================================== */}
      {(isAddingProduct || editingProduct) && (
        <ProductEditorModal
          product={editingProduct}
          onClose={() => {
            setIsAddingProduct(false);
            setEditingProduct(null);
          }}
          onSave={(prodData) => {
            if (editingProduct) {
              updateProduct(editingProduct.id, prodData);
              showToast(`Updated "${prodData.name}"`);
            } else {
              addProduct(prodData);
              showToast(`Added new item "${prodData.name}"`);
            }
            setProducts(getStoredProducts());
            setIsAddingProduct(false);
            setEditingProduct(null);
          }}
        />
      )}

      {/* ======================================================== */}
      {/* MODAL: INVOICE / RECEIPT VIEWER                          */}
      {/* ======================================================== */}
      {viewingOrderInvoice && (
        <OrderInvoiceModal
          order={viewingOrderInvoice}
          onClose={() => setViewingOrderInvoice(null)}
        />
      )}

      {/* ======================================================== */}
      {/* MODAL: ADD COUPON MODAL                                  */}
      {/* ======================================================== */}
      {isAddingCoupon && (
        <CouponEditorModal
          onClose={() => setIsAddingCoupon(false)}
          onSave={(coupon) => {
            const ok = addCoupon(coupon);
            if (ok) {
              setCoupons(getStoredCoupons());
              showToast(`Coupon ${coupon.code} created!`);
              setIsAddingCoupon(false);
            } else {
              alert(`Coupon ${coupon.code} already exists!`);
            }
          }}
        />
      )}

      {/* ======================================================== */}
      {/* MODAL: PAYMENT GATEWAY EDITOR (EDIT VPA, KEYS, QR, ETC.)  */}
      {/* ======================================================== */}
      {isPaymentEditorModalOpen && (
        <PaymentGatewayEditorModal
          isOpen={isPaymentEditorModalOpen}
          onClose={() => setIsPaymentEditorModalOpen(false)}
          onSaved={(newCfg) => {
            setGatewayConfig(newCfg);
            showToast('Payment gateway updated!');
          }}
        />
      )}

      {/* ======================================================== */}
      {/* MODAL: PAYMENT GATEWAY SIMULATOR                         */}
      {/* ======================================================== */}
      {isPaymentSimulatorOpen && (
        <PaymentGatewayModal
          isOpen={isPaymentSimulatorOpen}
          onClose={() => setIsPaymentSimulatorOpen(false)}
          orderId={`SIM-${Date.now().toString().slice(-4)}`}
          amount={250}
          customerName="Store Admin Test"
          purposeTitle="Admin Gateway Verification"
          allowCash={true}
          onPaymentSuccess={(res) => {
            showToast(`Simulated Payment of ₹${res.amount} Confirmed via ${res.paymentMethod}!`);
            setIsPaymentSimulatorOpen(false);
          }}
        />
      )}
    </div>
  );
};

// ========================================================
// SUB-COMPONENT: ORDER INVOICE MODAL
// ========================================================
interface OrderInvoiceModalProps {
  order: ShopOrder;
  onClose: () => void;
}

const OrderInvoiceModal: React.FC<OrderInvoiceModalProps> = ({ order, onClose }) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-[2rem] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative animate-fadeIn">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 text-slate-400 hover:text-slate-600 p-2 rounded-xl"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Invoice Header */}
        <div className="text-center border-b border-slate-200 pb-4">
          <h2 className="text-lg font-black text-slate-900 tracking-tight">SS SUPER MARKET</h2>
          <p className="text-xs text-slate-500">12, Bazaar Street, Tamil Nadu | sssmart.in</p>
          <p className="text-[11px] text-slate-400 font-mono mt-0.5">Phone: +91 72993 99199</p>
          <div className="mt-2 inline-block px-3 py-1 rounded-full bg-slate-100 text-slate-800 text-xs font-black">
            TAX INVOICE / DELIVERY CHALLAN
          </div>
        </div>

        {/* Invoice Meta */}
        <div className="grid grid-cols-2 gap-2 text-xs py-3 border-b border-slate-100">
          <div>
            <span className="text-slate-400">Order ID:</span>{' '}
            <strong className="text-slate-900">{order.id}</strong>
          </div>
          <div className="text-right">
            <span className="text-slate-400">Date:</span>{' '}
            <strong className="text-slate-900">
              {new Date(order.createdAt).toLocaleDateString()}
            </strong>
          </div>
          <div>
            <span className="text-slate-400">Customer:</span>{' '}
            <strong className="text-slate-900">{order.customerName}</strong>
          </div>
          <div className="text-right">
            <span className="text-slate-400">Mobile:</span>{' '}
            <strong className="text-slate-900">+91 {order.customerPhone}</strong>
          </div>
        </div>

        {/* Delivery Address */}
        <div className="py-2.5 border-b border-slate-100 text-xs text-slate-700">
          <div className="text-[10px] uppercase font-bold text-slate-400">Delivery Address:</div>
          <p className="font-semibold">
            {order.address.doorAndStreet}, {order.address.areaLandmark}, {order.address.city} -{' '}
            {order.address.pincode}
          </p>
          <p className="text-slate-500 text-[11px] mt-0.5">Slot: {order.deliverySlot}</p>
        </div>

        {/* Items Table */}
        <div className="py-3 border-b border-slate-100 text-xs">
          <div className="flex items-center justify-between font-bold text-slate-400 text-[10px] uppercase mb-1.5">
            <span>Item</span>
            <span>Qty x Price</span>
            <span>Total</span>
          </div>
          <div className="space-y-1">
            {order.items.map((it, idx) => (
              <div key={idx} className="flex items-center justify-between py-1">
                <span className="font-medium text-slate-800 max-w-[180px] truncate">
                  {it.productName} ({it.variantLabel})
                </span>
                <span className="text-slate-500">
                  {it.quantity} x ₹{it.price}
                </span>
                <span className="font-bold text-slate-900">₹{it.total}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bill Summary */}
        <div className="py-3 border-b border-slate-100 space-y-1 text-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span>Subtotal MRP:</span>
            <span>₹{order.mrpTotal}</span>
          </div>
          <div className="flex items-center justify-between text-emerald-700 font-bold">
            <span>Store Savings:</span>
            <span>-₹{order.savingsTotal}</span>
          </div>
          {order.couponDiscount > 0 && (
            <div className="flex items-center justify-between text-[#E6007E] font-bold">
              <span>Coupon ({order.couponCode}):</span>
              <span>-₹{order.couponDiscount}</span>
            </div>
          )}
          {order.pointsDiscount > 0 && (
            <div className="flex items-center justify-between text-amber-700 font-bold">
              <span>Points Discount ({order.pointsRedeemed} Pts):</span>
              <span>-₹{order.pointsDiscount}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-slate-600">
            <span>Delivery Charge:</span>
            <span>{order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}</span>
          </div>
          <div className="flex items-center justify-between pt-2 text-sm font-black text-slate-900 border-t border-slate-200">
            <span>NET PAYABLE:</span>
            <span>₹{order.totalAmount}</span>
          </div>
          <div className="text-[11px] text-slate-500 pt-0.5">
            Payment Mode: {order.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'UPI / Online'}
          </div>
        </div>

        {/* Scratch Card Token */}
        {order.scratchEligibleBillNo && (
          <div className="mt-3 p-2.5 rounded-xl bg-pink-50 border border-pink-200 text-center text-xs">
            <span className="text-[10px] font-bold text-pink-700 uppercase">
              Eligible for Instant Scratch & Win:
            </span>
            <div className="font-mono font-black text-pink-900 text-sm">
              {order.scratchEligibleBillNo}
            </div>
          </div>
        )}

        {/* Print & Close */}
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-600 text-xs font-bold hover:bg-slate-100"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-black shadow-md cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Invoice</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ========================================================
// SUB-COMPONENT: COUPON EDITOR MODAL
// ========================================================
interface CouponEditorModalProps {
  onClose: () => void;
  onSave: (coupon: StoreCoupon) => void;
}

const CouponEditorModal: React.FC<CouponEditorModalProps> = ({ onClose, onSave }) => {
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'flat' | 'percent'>('flat');
  const [discountValue, setDiscountValue] = useState(50);
  const [minOrder, setMinOrder] = useState(399);
  const [label, setLabel] = useState('');
  const [tamilLabel, setTamilLabel] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      alert('Please enter Coupon Code');
      return;
    }

    onSave({
      code: code.trim().toUpperCase(),
      discount: discountType === 'flat' ? discountValue : undefined,
      percent: discountType === 'percent' ? discountValue : undefined,
      maxDiscount: discountType === 'percent' ? 150 : undefined,
      minOrder,
      label: label.trim() || `${discountType === 'flat' ? `₹${discountValue}` : `${discountValue}%`} OFF on ₹${minOrder}+`,
      tamilLabel: tamilLabel.trim() || `ரூ.${minOrder}-க்கு மேல் ${discountType === 'flat' ? `₹${discountValue}` : `${discountValue}%`} தள்ளுபடி`,
      isActive: true
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-[2rem] max-w-md w-full p-6 shadow-2xl border border-slate-200 relative animate-fadeIn">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 text-slate-400 hover:text-slate-600 p-2 rounded-xl"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-base font-black text-slate-900 mb-1">Create Promotional Coupon</h3>
        <p className="text-xs text-slate-500 mb-4">புதிய சலுகைக் குறியீட்டை உருவாக்கவும்.</p>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700">Coupon Code (e.g. DIWALI50) *</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="FESTIVAL50"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold text-slate-900 uppercase"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700">Discount Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              >
                <option value="flat">Flat ₹ Discount</option>
                <option value="percent">Percentage % Discount</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700">
                {discountType === 'flat' ? 'Amount (₹)' : 'Percent (%)'}
              </label>
              <input
                type="number"
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-emerald-700"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700">Minimum Order Total (₹)</label>
            <input
              type="number"
              required
              value={minOrder}
              onChange={(e) => setMinOrder(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700">Offer Title (English)</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. ₹50 OFF on orders above ₹399"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700">விளக்கம் (தமிழ்)</label>
            <input
              type="text"
              value={tamilLabel}
              onChange={(e) => setTamilLabel(e.target.value)}
              placeholder="எ.கா. ரூ.399-க்கு மேல் ₹50 தள்ளுபடி"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black"
            >
              Save Coupon
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
