import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Barcode,
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  Smartphone,
  CheckCircle2,
  Clock,
  User,
  ShoppingBag,
  CreditCard,
  Banknote,
  Sparkles,
  ArrowLeft,
  X,
  RefreshCw,
  PauseCircle,
  PlayCircle,
  DollarSign,
  Maximize2,
  Minimize2,
  FileText,
  Settings
} from 'lucide-react';
import { ShopProduct, ProductVariant, AdminUser, CustomerAccount } from '../../types';
import { getStoredProducts, SHOP_CATEGORIES } from '../../utils/shopEngine';
import { getCustomerAccounts, saveCustomerAccount, recordRedeemedBill, getRedeemedBills } from '../../utils/prizeEngine';
import { BarcodeScannerModal } from '../common/BarcodeScannerModal';
import { PaymentGatewayModal } from '../payment/PaymentGatewayModal';
import { PaymentGatewayEditorModal } from '../payment/PaymentGatewayEditorModal';
import { PaymentConfirmationResult } from '../../utils/paymentGateway';

export interface POSCartItem {
  id: string; // unique item line id
  productId: string;
  name: string;
  tamilName?: string;
  variantLabel: string;
  price: number;
  mrp: number;
  quantity: number;
  barcode?: string;
  imageUrl?: string;
  imageEmoji?: string;
}

interface POSHeldBill {
  id: string;
  timestamp: string;
  items: POSCartItem[];
  customerPhone: string;
  customerName?: string;
  totalAmount: number;
}

interface POSBillingSystemProps {
  cashierUser: AdminUser;
  onExit: () => void;
}

const POS_REGISTER_STATS_KEY = 'ss_pos_register_daily_stats_v1';

interface RegisterStats {
  date: string;
  totalBills: number;
  totalSales: number;
  cashSales: number;
  upiSales: number;
  cardSales: number;
}

export const POSBillingSystem: React.FC<POSBillingSystemProps> = ({ cashierUser, onExit }) => {
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [cart, setCart] = useState<POSCartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Customer Loyalty Lookup
  const [customerPhone, setCustomerPhone] = useState('');
  const [matchedCustomer, setMatchedCustomer] = useState<CustomerAccount | null>(null);
  const [redeemLoyaltyPoints, setRedeemLoyaltyPoints] = useState(false);

  // Scanner and Payment Modals
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isPaymentGatewayOpen, setIsPaymentGatewayOpen] = useState(false);
  const [isPaymentEditorOpen, setIsPaymentEditorOpen] = useState(false);
  const [isCashModalOpen, setIsCashModalOpen] = useState(false);
  const [cashTendered, setCashTendered] = useState<string>('');

  // Held Bills
  const [heldBills, setHeldBills] = useState<POSHeldBill[]>([]);
  const [showHeldBillsDropdown, setShowHeldBillsDropdown] = useState(false);

  // Completed Receipt View
  const [completedBill, setCompletedBill] = useState<{
    billNo: string;
    items: POSCartItem[];
    subtotal: number;
    savings: number;
    pointsDiscount: number;
    totalAmount: number;
    paymentMethod: string;
    txnRef?: string;
    customerPhone?: string;
    customerName?: string;
    timestamp: string;
    pointsEarned: number;
  } | null>(null);

  // Custom Loose Item Modal
  const [isCustomItemModalOpen, setIsCustomItemModalOpen] = useState(false);
  const [customItemName, setCustomItemName] = useState('');
  const [customItemPrice, setCustomItemPrice] = useState('');
  const [customItemQty, setCustomItemQty] = useState('1');

  // Register Daily Stats
  const [registerStats, setRegisterStats] = useState<RegisterStats>(() => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const raw = localStorage.getItem(POS_REGISTER_STATS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.date === today) return parsed;
      }
    } catch {
      // ignore
    }
    return {
      date: today,
      totalBills: 0,
      totalSales: 0,
      cashSales: 0,
      upiSales: 0,
      cardSales: 0
    };
  });

  // Fullscreen toggle state
  const [isFullscreen, setIsFullscreen] = useState(false);
  const barcodeInputRef = useRef<HTMLInputElement | null>(null);

  // Load products on mount
  useEffect(() => {
    setProducts(getStoredProducts());
  }, []);

  // Customer phone lookup
  useEffect(() => {
    const clean = customerPhone.replace(/[^0-9]/g, '');
    if (clean.length === 10) {
      const accounts = getCustomerAccounts();
      const found = accounts.find((a) => a.whatsappNumber === clean);
      setMatchedCustomer(found || null);
    } else {
      setMatchedCustomer(null);
      setRedeemLoyaltyPoints(false);
    }
  }, [customerPhone]);

  // Hardware barcode scanner continuous listener (when focus is outside input)
  useEffect(() => {
    let buffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is inside a text input or modal
      const activeTag = (document.activeElement as HTMLElement)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      const currentTime = Date.now();
      if (currentTime - lastKeyTime > 200) {
        buffer = '';
      }
      lastKeyTime = currentTime;

      if (e.key === 'Enter') {
        if (buffer.length >= 3) {
          e.preventDefault();
          handleBarcodeScan(buffer.trim());
          buffer = '';
        }
      } else if (e.key.length === 1) {
        buffer += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [products]);

  // Handle scanned barcode (from hardware scanner or camera modal)
  const handleBarcodeScan = (scannedCode: string) => {
    const cleanCode = scannedCode.trim();
    // 1. Check if matching product exists
    const match = products.find(
      (p) => p.barcode && p.barcode.trim().toLowerCase() === cleanCode.toLowerCase()
    );

    if (match) {
      const variant = match.variants?.[0] || {
        id: 'v1',
        label: '1 unit',
        price: 100,
        mrp: 110,
        inStock: true
      };
      addItemToCart(match, variant);
    } else {
      // Prompt user or add as generic barcode item
      alert(`Scanned Barcode: ${cleanCode}\nNo existing product found with this barcode in store catalog.`);
    }
  };

  // Add item to cart
  const addItemToCart = (product: ShopProduct, variant: ProductVariant) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.productId === product.id && item.variantLabel === variant.label
      );
      if (existingIdx !== -1) {
        const next = [...prev];
        next[existingIdx].quantity += 1;
        return next;
      }
      const newItem: POSCartItem = {
        id: `pos-line-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        productId: product.id,
        name: product.name,
        tamilName: product.tamilName,
        variantLabel: variant.label,
        price: variant.price,
        mrp: variant.mrp || variant.price,
        quantity: 1,
        barcode: product.barcode,
        imageUrl: product.imageUrl,
        imageEmoji: product.imageEmoji
      };
      return [...prev, newItem];
    });
  };

  const updateItemQty = (lineId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === lineId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as POSCartItem[]
    );
  };

  const removeItem = (lineId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== lineId));
  };

  const clearCart = () => {
    if (cart.length > 0 && !confirm('Clear current billing cart? (பில்லை அழிக்கவா?)')) return;
    setCart([]);
    setCustomerPhone('');
    setMatchedCustomer(null);
    setRedeemLoyaltyPoints(false);
  };

  // Calculations
  const { subtotal, mrpTotal, savings, pointsDiscount, netPayable, totalItemsCount } = useMemo(() => {
    let sub = 0;
    let mrp = 0;
    let count = 0;

    cart.forEach((item) => {
      sub += item.price * item.quantity;
      mrp += item.mrp * item.quantity;
      count += item.quantity;
    });

    const sv = Math.max(0, mrp - sub);

    // Points discount: if redeemed, 100 points = ₹10 (capped at subtotal)
    let pDisc = 0;
    if (redeemLoyaltyPoints && matchedCustomer && matchedCustomer.walletBalance >= 100) {
      const maxDiscountFromPoints = Math.floor(matchedCustomer.walletBalance / 100) * 10;
      pDisc = Math.min(maxDiscountFromPoints, Math.floor(sub * 0.5)); // max 50% of bill
    }

    const net = Math.max(0, Math.round(sub - pDisc));

    return {
      subtotal: sub,
      mrpTotal: mrp,
      savings: sv,
      pointsDiscount: pDisc,
      netPayable: net,
      totalItemsCount: count
    };
  }, [cart, redeemLoyaltyPoints, matchedCustomer]);

  // Filtered products for search & category
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCategory === 'all' || p.category === selectedCategory;
      if (!matchCat) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        p.name.toLowerCase().includes(q) ||
        p.tamilName.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.includes(q)) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory]);

  // Hold Bill
  const handleHoldBill = () => {
    if (cart.length === 0) return;
    const newHold: POSHeldBill = {
      id: `HOLD-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toLocaleTimeString(),
      items: [...cart],
      customerPhone,
      customerName: matchedCustomer?.name,
      totalAmount: netPayable
    };
    setHeldBills((prev) => [newHold, ...prev]);
    setCart([]);
    setCustomerPhone('');
    setMatchedCustomer(null);
    setRedeemLoyaltyPoints(false);
  };

  // Recall Bill
  const handleRecallBill = (held: POSHeldBill) => {
    if (cart.length > 0) {
      if (!confirm('Current cart has items. Hold current bill before recalling?')) return;
      handleHoldBill();
    }
    setCart(held.items);
    setCustomerPhone(held.customerPhone || '');
    setHeldBills((prev) => prev.filter((b) => b.id !== held.id));
    setShowHeldBillsDropdown(false);
  };

  // Complete Bill & Record Sale
  const handleCompleteSale = (paymentMethod: 'cash' | 'gpay' | 'card', txnRef?: string) => {
    if (cart.length === 0) return;

    const billNo = `SS-POS-${Date.now().toString().slice(-6)}`;
    const timestamp = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Calculate loyalty points earned (100 Rs = 5 points)
    const pointsEarned = Math.floor((netPayable / 100) * 5);

    // Update customer loyalty points if customer is linked
    if (matchedCustomer) {
      let nextBalance = matchedCustomer.walletBalance + pointsEarned;
      if (redeemLoyaltyPoints && pointsDiscount > 0) {
        const pointsDeducted = (pointsDiscount / 10) * 100;
        nextBalance = Math.max(0, nextBalance - pointsDeducted);
      }
      saveCustomerAccount({
        ...matchedCustomer,
        walletBalance: nextBalance,
        totalPointsEarned: (matchedCustomer.totalPointsEarned || 0) + pointsEarned
      });
    }

    // Automatically record into system bills so the customer can scratch & win or claim prizes!
    try {
      const existingBills = getRedeemedBills();
      if (!existingBills.some((b) => b.billNumber === billNo)) {
        recordRedeemedBill({
          billNumber: billNo,
          billAmount: netPayable,
          redeemedAt: new Date().toISOString(),
          claimed: false,
          customerPhone: customerPhone || 'Counter-Walk-In',
          prize: {
            id: 'pos-receipt',
            name: `SS Super Market POS Purchase (₹${netPayable})`,
            category: 'Store Purchase',
            description: `Billed at Counter #1 by ${cashierUser.fullName}`,
            tag: 'Counter Bill',
            minAmount: 99,
            maxAmount: 100000,
            iconName: 'Receipt'
          }
        });
      }
    } catch {
      // ignore
    }

    // Update Register stats
    const nextStats: RegisterStats = {
      ...registerStats,
      totalBills: registerStats.totalBills + 1,
      totalSales: registerStats.totalSales + netPayable,
      cashSales: registerStats.cashSales + (paymentMethod === 'cash' ? netPayable : 0),
      upiSales: registerStats.upiSales + (paymentMethod === 'gpay' ? netPayable : 0),
      cardSales: registerStats.cardSales + (paymentMethod === 'card' ? netPayable : 0)
    };
    setRegisterStats(nextStats);
    localStorage.setItem(POS_REGISTER_STATS_KEY, JSON.stringify(nextStats));

    // Open receipt modal
    setCompletedBill({
      billNo,
      items: [...cart],
      subtotal,
      savings,
      pointsDiscount,
      totalAmount: netPayable,
      paymentMethod,
      txnRef,
      customerPhone,
      customerName: matchedCustomer?.name,
      timestamp,
      pointsEarned
    });

    // Reset current working cart
    setCart([]);
    setCustomerPhone('');
    setMatchedCustomer(null);
    setRedeemLoyaltyPoints(false);
    setIsPaymentGatewayOpen(false);
    setIsCashModalOpen(false);
  };

  // Add Custom Loose Item
  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const pr = parseFloat(customItemPrice);
    const qt = parseFloat(customItemQty) || 1;
    if (!customItemName.trim() || isNaN(pr) || pr <= 0) {
      alert('Please enter valid item name and price');
      return;
    }

    const customLine: POSCartItem = {
      id: `pos-custom-${Date.now()}`,
      productId: `custom-${Date.now()}`,
      name: customItemName.trim(),
      tamilName: 'சில்லறை பொருள்',
      variantLabel: `${qt} Unit/Kg`,
      price: pr,
      mrp: pr,
      quantity: qt,
      imageEmoji: '⚖️'
    };

    setCart((prev) => [...prev, customLine]);
    setCustomItemName('');
    setCustomItemPrice('');
    setCustomItemQty('1');
    setIsCustomItemModalOpen(false);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-100 flex flex-col text-slate-800 font-sans overflow-hidden">
      {/* POS TOP NAVBAR */}
      <header className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold"
            title="Exit POS to Store Home"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Store</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#E6007E] to-blue-600 flex items-center justify-center font-black text-sm">
              SS
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-black tracking-tight">SS SUPER MARKET POS</h1>
                <span className="text-[10px] font-black uppercase bg-emerald-500 text-black px-1.5 py-0.2 rounded-md">
                  Counter #1
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Cashier: <strong>{cashierUser.fullName}</strong> ({cashierUser.username})
              </p>
            </div>
          </div>
        </div>

        {/* Center: Register Daily Stats Pill */}
        <div className="hidden lg:flex items-center gap-4 bg-slate-800/80 px-4 py-1.5 rounded-xl border border-slate-700/60 text-xs">
          <div className="flex items-center gap-1.5 text-slate-300">
            <ShoppingBag className="w-3.5 h-3.5 text-blue-400" />
            <span>Bills: <strong className="text-white">{registerStats.totalBills}</strong></span>
          </div>
          <div className="h-3 w-px bg-slate-700" />
          <div className="flex items-center gap-1.5 text-slate-300">
            <Banknote className="w-3.5 h-3.5 text-emerald-400" />
            <span>Cash: <strong className="text-emerald-400 font-mono">₹{registerStats.cashSales}</strong></span>
          </div>
          <div className="h-3 w-px bg-slate-700" />
          <div className="flex items-center gap-1.5 text-slate-300">
            <Smartphone className="w-3.5 h-3.5 text-purple-400" />
            <span>GPay/UPI: <strong className="text-purple-400 font-mono">₹{registerStats.upiSales}</strong></span>
          </div>
          <div className="h-3 w-px bg-slate-700" />
          <div className="flex items-center gap-1.5 text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Total: <strong className="text-amber-400 font-mono">₹{registerStats.totalSales}</strong></span>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Held Bills Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowHeldBillsDropdown(!showHeldBillsDropdown)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                heldBills.length > 0
                  ? 'bg-amber-500 text-black animate-pulse'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <PauseCircle className="w-4 h-4" />
              <span>Held Bills ({heldBills.length})</span>
            </button>

            {showHeldBillsDropdown && heldBills.length > 0 && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 space-y-1 animate-fadeIn">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2 py-1">
                  Parked Customers (ஹோல்ட் பில்கள்)
                </div>
                {heldBills.map((held) => (
                  <div
                    key={held.id}
                    onClick={() => handleRecallBill(held)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer flex items-center justify-between text-xs transition-colors"
                  >
                    <div>
                      <span className="font-bold text-white block">
                        {held.customerName || held.customerPhone || 'Walk-in'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {held.items.length} items • {held.timestamp}
                      </span>
                    </div>
                    <span className="font-mono font-black text-emerald-400">
                      ₹{held.totalAmount}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* MAIN TWO-COLUMN POS LAYOUT */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* LEFT COLUMN: PRODUCT CATALOG & BARCODE SCANNER ENTRY */}
        <div className="flex-1 flex flex-col border-r border-slate-200 bg-white overflow-hidden">
          {/* Top Search & Barcode Action Bar */}
          <div className="p-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="flex-1 min-w-[200px] relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                ref={barcodeInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Item / Tamil Name / Barcode..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600 shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Camera Barcode Scanner Trigger */}
            <button
              type="button"
              onClick={() => setIsScannerOpen(true)}
              className="px-3 py-2 rounded-xl bg-gradient-to-r from-[#E6007E] to-blue-600 hover:opacity-90 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Barcode className="w-4 h-4" />
              <span>Scan Barcode</span>
            </button>

            {/* Add Custom Loose Item */}
            <button
              type="button"
              onClick={() => setIsCustomItemModalOpen(true)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Custom Loose Item</span>
            </button>
          </div>

          {/* Category Tabs */}
          <div className="px-3 py-2 border-b border-slate-100 bg-white flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {SHOP_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.emoji} {cat.name}
              </button>
            ))}
          </div>

          {/* Product Cards Grid */}
          <div className="flex-1 p-3 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 content-start">
            {filteredProducts.map((p) => {
              const primaryVariant = p.variants?.[0] || {
                id: 'v1',
                label: '1 unit',
                price: 100,
                mrp: 110,
                inStock: true
              };

              return (
                <div
                  key={p.id}
                  onClick={() => addItemToCart(p, primaryVariant)}
                  className="p-2.5 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:shadow-md transition-all bg-white flex flex-col justify-between cursor-pointer group select-none relative"
                >
                  {/* Photo or Emoji */}
                  <div className="w-full aspect-4/3 rounded-xl bg-slate-100 mb-2 overflow-hidden flex items-center justify-center relative">
                    <img
                      src={p.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80'}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
                      }}
                    />

                    {p.badge && (
                      <span className="absolute top-1 left-1 text-[9px] font-black uppercase bg-[#E6007E] text-white px-1.5 py-0.5 rounded-md shadow-xs">
                        {p.badge}
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-black text-slate-900 line-clamp-1 group-hover:text-emerald-700">
                      {p.name}
                    </h4>
                    <p className="text-[10px] text-slate-500 line-clamp-1">
                      {p.tamilName}
                    </p>
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-black text-slate-900 font-mono">
                        ₹{primaryVariant.price}
                      </span>
                      {primaryVariant.mrp > primaryVariant.price && (
                        <span className="text-[10px] text-slate-400 line-through ml-1 font-mono">
                          ₹{primaryVariant.mrp}
                        </span>
                      )}
                    </div>

                    <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: LIVE CART & BILL REGISTER */}
        <div className="w-full md:w-[420px] lg:w-[460px] flex flex-col bg-slate-50 overflow-hidden border-t md:border-t-0 shrink-0">
          {/* Customer Loyalty Link Strip */}
          <div className="p-3 border-b border-slate-200 bg-white space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-700" />
                <span>Customer Loyalty (வாடிக்கையாளர்)</span>
              </span>
              {matchedCustomer && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  ✓ Verified Account
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="tel"
                maxLength={10}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Enter 10-digit Mobile Number"
                className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold font-mono focus:outline-hidden focus:border-emerald-600"
              />
              {customerPhone && (
                <button
                  type="button"
                  onClick={() => setCustomerPhone('')}
                  className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Matched Customer Details */}
            {matchedCustomer && (
              <div className="p-2 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs flex items-center justify-between animate-fadeIn">
                <div>
                  <strong className="text-slate-900 block">{matchedCustomer.name}</strong>
                  <span className="text-[11px] text-emerald-800 font-semibold">
                    Wallet: <strong>{matchedCustomer.walletBalance} Coins</strong>
                  </span>
                </div>

                {matchedCustomer.walletBalance >= 100 && (
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={redeemLoyaltyPoints}
                      onChange={(e) => setRedeemLoyaltyPoints(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Redeem Coins</span>
                  </label>
                )}
              </div>
            )}
          </div>

          {/* Cart Items List */}
          <div className="flex-1 p-3 overflow-y-auto space-y-2">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 py-12 space-y-2">
                <ShoppingBag className="w-12 h-12 text-slate-300 stroke-1" />
                <p className="text-xs font-bold text-slate-600">Cart is Empty</p>
                <p className="text-[11px] text-slate-400 text-center max-w-xs">
                  Scan barcode or click items from left catalog to start billing.
                </p>
              </div>
            ) : (
              cart.map((item, idx) => (
                <div
                  key={`cart-item-${item.id}-${idx}`}
                  className="p-2.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-between gap-3 text-xs animate-fadeIn"
                >
                  {/* Line Number & Name */}
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h5 className="font-bold text-slate-900 truncate">{item.name}</h5>
                      <span className="text-[10px] text-slate-500 block">
                        ₹{item.price} • {item.variantLabel}
                      </span>
                    </div>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateItemQty(item.id, -1)}
                      className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-7 text-center font-black font-mono text-slate-900 text-xs">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateItemQty(item.id, 1)}
                      className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Total & Delete */}
                  <div className="text-right shrink-0">
                    <span className="font-black text-slate-900 font-mono block">
                      ₹{item.price * item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-slate-300 hover:text-rose-600 transition-colors p-0.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Footer Calculations & Payment Action Buttons */}
          <div className="p-3.5 bg-white border-t border-slate-200 space-y-3 shrink-0">
            {/* Summary Lines */}
            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Total Items / Qty:</span>
                <span className="font-bold text-slate-900">{cart.length} items ({totalItemsCount} pcs)</span>
              </div>
              <div className="flex justify-between">
                <span>Subtotal (விலை):</span>
                <span className="font-bold text-slate-900 font-mono">₹{subtotal}</span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Customer Savings (சேமிப்பு):</span>
                  <span className="font-mono">-₹{savings}</span>
                </div>
              )}
              {pointsDiscount > 0 && (
                <div className="flex justify-between text-amber-700 font-bold">
                  <span>Points Discount:</span>
                  <span className="font-mono">-₹{pointsDiscount}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 border-t border-slate-100 text-sm font-black text-slate-900">
                <span>Net Payable (செலுத்த வேண்டிய தொகை):</span>
                <span className="text-xl font-black text-emerald-700 font-mono">
                  ₹{netPayable.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Fast Auxiliary Buttons: Hold, Clear */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleHoldBill}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors disabled:opacity-40 flex items-center justify-center gap-1.5"
              >
                <PauseCircle className="w-3.5 h-3.5" />
                <span>Hold Bill</span>
              </button>

              <button
                type="button"
                disabled={cart.length === 0}
                onClick={clearCart}
                className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-colors disabled:opacity-40 flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>

            {/* PAYMENT ACTION BUTTONS */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              {/* Cash Button */}
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => {
                  setCashTendered(netPayable.toString());
                  setIsCashModalOpen(true);
                }}
                className="py-3 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-black text-xs shadow-md transition-all cursor-pointer flex flex-col items-center justify-center gap-1"
              >
                <div className="flex items-center gap-1.5">
                  <Banknote className="w-4 h-4" />
                  <span>Cash (ரொக்கம்)</span>
                </div>
                <span className="text-[10px] font-normal opacity-90">Instant Receipt</span>
              </button>

              {/* Google Pay / UPI Button (Gateway with hidden number 7299399199) */}
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => setIsPaymentGatewayOpen(true)}
                className="py-3 px-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-40 text-white font-black text-xs shadow-md transition-all cursor-pointer flex flex-col items-center justify-center gap-1"
              >
                <div className="flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-blue-300" />
                  <span>Google Pay / UPI</span>
                </div>
                <span className="text-[10px] font-normal opacity-90">Official Gateway QR</span>
              </button>
            </div>

            <div className="flex items-center justify-end pt-1">
              <button
                type="button"
                onClick={() => setIsPaymentEditorOpen(true)}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Settings className="w-3 h-3" />
                <span>Edit Payment Gateway (UPI / QR)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CASH TENDER MODAL */}
      {isCashModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 text-left space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
                <Banknote className="w-5 h-5 text-emerald-600" />
                <span>Cash Payment Counter (ரொக்கம்)</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCashModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold text-slate-500">Bill Amount Due:</span>
              <div className="text-2xl font-black text-slate-900 font-mono">
                ₹{netPayable.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                Cash Received from Customer (பெற்ற பணம்):
              </label>
              <input
                type="number"
                autoFocus
                value={cashTendered}
                onChange={(e) => setCashTendered(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono font-black text-lg text-slate-900 focus:outline-hidden focus:border-emerald-600"
              />
            </div>

            {/* Quick Currency Presets */}
            <div className="grid grid-cols-4 gap-1.5">
              {[100, 200, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashTendered(amt.toString())}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
                >
                  ₹{amt}
                </button>
              ))}
            </div>

            {/* Change to Return Calculation */}
            {parseFloat(cashTendered) >= netPayable && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs flex items-center justify-between">
                <span className="font-bold text-emerald-900">Change to Return (மீதி):</span>
                <strong className="text-base font-black text-emerald-700 font-mono">
                  ₹{(parseFloat(cashTendered) - netPayable).toFixed(2)}
                </strong>
              </div>
            )}

            <button
              type="button"
              disabled={parseFloat(cashTendered) < netPayable || isNaN(parseFloat(cashTendered))}
              onClick={() => handleCompleteSale('cash')}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Complete Sale & Print Receipt</span>
            </button>
          </div>
        </div>
      )}

      {/* CUSTOM LOOSE ITEM MODAL */}
      {isCustomItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 text-left space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-600" />
                <span>Add Loose Grocery / Custom Item</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCustomItemModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomItem} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Item Name (பொருள் பெயர்) *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={customItemName}
                  onChange={(e) => setCustomItemName(e.target.value)}
                  placeholder="e.g. Tomato / Onion / Curry Leaves"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={customItemPrice}
                    onChange={(e) => setCustomItemPrice(e.target.value)}
                    placeholder="45"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Quantity / Weight</label>
                  <input
                    type="number"
                    step="0.1"
                    value={customItemQty}
                    onChange={(e) => setCustomItemQty(e.target.value)}
                    placeholder="1"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-black text-xs shadow-md transition-all cursor-pointer"
              >
                Add to Current Bill
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SECURED PAYMENT GATEWAY MODAL (WITH GPAY & HIDDEN 7299399199 TARGET) */}
      {isPaymentGatewayOpen && (
        <PaymentGatewayModal
          isOpen={isPaymentGatewayOpen}
          onClose={() => setIsPaymentGatewayOpen(false)}
          orderId={`POS-${Date.now().toString().slice(-6)}`}
          amount={netPayable}
          customerName={matchedCustomer?.name || 'Store Customer'}
          customerPhone={customerPhone}
          itemCount={cart.length}
          purposeTitle="SS Mart POS Billing"
          allowCash={true}
          onPaymentSuccess={(res: PaymentConfirmationResult) => {
            handleCompleteSale('gpay', res.transactionId);
          }}
        />
      )}

      {/* PAYMENT GATEWAY CONFIGURATION EDITOR MODAL */}
      {isPaymentEditorOpen && (
        <PaymentGatewayEditorModal
          isOpen={isPaymentEditorOpen}
          onClose={() => setIsPaymentEditorOpen(false)}
        />
      )}

      {/* CAMERA BARCODE SCANNER MODAL */}
      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleBarcodeScan}
      />

      {/* COMPLETED BILL THERMAL RECEIPT MODAL */}
      {completedBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/80 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 text-left my-auto space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-black text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Sale Completed Successfully!</span>
              </span>
              <button
                type="button"
                onClick={() => setCompletedBill(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Thermal Slip Simulation Box */}
            <div
              id="pos-thermal-receipt"
              className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono space-y-2 text-slate-900"
            >
              <div className="text-center space-y-0.5 border-b border-dashed border-slate-300 pb-2">
                <h3 className="font-black text-base tracking-wider">SS SUPER MARKET</h3>
                <p className="text-[10px] text-slate-600">Fresh Groceries & Household Essentials</p>
                <p className="text-[10px] text-slate-500">GST: 33AAAAA0000A1Z5 • FSSAI: 12423000000000</p>
                <p className="text-[10px] text-slate-500">Helpline WhatsApp: 7299399199</p>
              </div>

              <div className="flex justify-between text-[11px] pt-1">
                <span>Bill: <strong>{completedBill.billNo}</strong></span>
                <span>{completedBill.timestamp}</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>Cashier: {cashierUser.fullName}</span>
                <span>Pay: {completedBill.paymentMethod.toUpperCase()}</span>
              </div>

              {completedBill.customerPhone && (
                <div className="text-[11px] text-slate-700 border-b border-dashed border-slate-200 pb-1">
                  Customer: {completedBill.customerName || 'Loyalty Member'} ({completedBill.customerPhone})
                </div>
              )}

              {/* Items List */}
              <div className="space-y-1 pt-1 border-b border-dashed border-slate-300 pb-2">
                <div className="flex justify-between font-bold text-[10px] text-slate-400">
                  <span>ITEM</span>
                  <span>QTY x RATE</span>
                  <span>AMT</span>
                </div>
                {completedBill.items.map((it, itIdx) => (
                  <div key={`bill-receipt-item-${it.id}-${itIdx}`} className="flex justify-between text-[11px]">
                    <span className="truncate max-w-[140px]">{it.name}</span>
                    <span className="text-slate-500">{it.quantity} x ₹{it.price}</span>
                    <span className="font-bold">₹{it.quantity * it.price}</span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="space-y-0.5 pt-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>₹{completedBill.subtotal}</span>
                </div>
                {completedBill.savings > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Store Savings:</span>
                    <span>-₹{completedBill.savings}</span>
                  </div>
                )}
                {completedBill.pointsDiscount > 0 && (
                  <div className="flex justify-between text-amber-700 font-bold">
                    <span>Points Redeemed:</span>
                    <span>-₹{completedBill.pointsDiscount}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black pt-1 border-t border-slate-300">
                  <span>NET TOTAL:</span>
                  <span>₹{completedBill.totalAmount}</span>
                </div>
              </div>

              {/* Savings Ribbon */}
              {completedBill.savings > 0 && (
                <div className="p-1.5 rounded-md bg-emerald-100 text-emerald-900 text-center font-bold text-[10px]">
                  🎉 You Saved ₹{completedBill.savings} Today at SS Super Market!
                </div>
              )}

              <div className="text-center pt-2 text-[10px] text-slate-500 border-t border-dashed border-slate-300 space-y-0.5">
                <p>Thank You For Shopping With Us!</p>
                <p className="font-bold text-slate-800">Visit Again • sssmart.in</p>
                <p className="text-[9px]">Scratch & Win gifts available on your online account!</p>
              </div>
            </div>

            {/* Print & Share Actions */}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Print Thermal Slip</span>
              </button>

              {completedBill.customerPhone ? (
                <a
                  href={`https://wa.me/91${completedBill.customerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                    `*SS SUPER MARKET - Digital Bill*\nBill No: ${completedBill.billNo}\nAmount: ₹${completedBill.totalAmount}\nItems: ${completedBill.items.length}\nYou Saved: ₹${completedBill.savings}\n\nLogin at sssmart.in to scratch your bill and win exciting gifts!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Send WhatsApp</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setCompletedBill(null)}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors"
                >
                  Done
                </button>
              )}
            </div>

            {/* Next Customer Button */}
            <button
              type="button"
              onClick={() => setCompletedBill(null)}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Next Customer (அடுத்த வாடிக்கையாளர்)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
