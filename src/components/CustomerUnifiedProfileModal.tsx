import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CustomerAccount,
  RedeemedBill,
  ShopOrder,
  ShopOrderStatus,
  CashVoucher
} from '../types';
import {
  updateCustomerProfile,
  getCashVouchers,
  hasCustomerGivenReview
} from '../utils/prizeEngine';
import { getStoredOrders } from '../utils/shopEngine';
import {
  User,
  Phone,
  Mail,
  MapPin,
  Home,
  Briefcase,
  Lock,
  Eye,
  EyeOff,
  Save,
  Truck,
  Package,
  Clock,
  CheckCircle2,
  History,
  Gift,
  Tag,
  Copy,
  Check,
  Headphones,
  MessageCircle,
  ExternalLink,
  Star,
  X,
  LogOut,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  ChevronRight,
  AlertCircle,
  ArrowRight,
  Building
} from 'lucide-react';

interface CustomerUnifiedProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerAccount;
  customerBills?: RedeemedBill[];
  onUpdateCustomer: (updated: CustomerAccount) => void;
  onLogout: () => void;
  onOpenOnlineShopping?: (initialTab?: 'home' | 'catalogue' | 'orders' | 'sell' | 'profile') => void;
  onOpenGoogleReview?: () => void;
  initialTab?: 'profile' | 'orders' | 'rewards' | 'support';
}

const STORE_WHATSAPP_NUMBER = '7299399199';
const STORE_CALL_NUMBER = '7299399199';

export const CustomerUnifiedProfileModal: React.FC<CustomerUnifiedProfileModalProps> = ({
  isOpen,
  onClose,
  customer,
  customerBills = [],
  onUpdateCustomer,
  onLogout,
  onOpenOnlineShopping,
  onOpenGoogleReview,
  initialTab = 'profile'
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'rewards' | 'support'>(initialTab);

  // Profile Form state
  const [name, setName] = useState(customer.name || '');
  const [email, setEmail] = useState(customer.email || '');
  const [doorAndStreet, setDoorAndStreet] = useState(customer.address || '');
  const [area, setArea] = useState(customer.area || '');
  const [city, setCity] = useState(customer.city || 'Chennai');
  const [pincode, setPincode] = useState(customer.pincode || '');
  const [password, setPassword] = useState(customer.password || '');
  const [showPassword, setShowPassword] = useState(false);
  const [addressType, setAddressType] = useState<'home' | 'work' | 'other'>('home');
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Orders State
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Cash Vouchers state
  const [cashVouchers, setCashVouchers] = useState<CashVoucher[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setName(customer.name || '');
    setEmail(customer.email || '');
    setDoorAndStreet(customer.address || '');
    setArea(customer.area || '');
    setCity(customer.city || 'Chennai');
    setPincode(customer.pincode || '');
    setPassword(customer.password || '');
    setSuccessMsg(null);
    setErrorMsg(null);

    // Load Orders
    const list = getStoredOrders(customer.whatsappNumber);
    setOrders(list);

    // Load Vouchers
    const allVouchers = getCashVouchers();
    const myVouchers = allVouchers.filter((v) => v.customerPhone === customer.whatsappNumber);
    setCashVouchers(myVouchers);
  }, [isOpen, customer]);

  if (!isOpen) return null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = updateCustomerProfile(customer.whatsappNumber, {
        name,
        email,
        address: doorAndStreet,
        area,
        city,
        pincode,
        password: password.trim() ? password.trim() : undefined
      });

      if (res.success && res.account) {
        onUpdateCustomer(res.account);
        setSuccessMsg('Profile and Delivery Address updated successfully! (சுயவிவரம் சேமிக்கப்பட்டது)');
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        setErrorMsg(res.error || 'Failed to update profile');
      }
    } catch {
      setErrorMsg('Could not save profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Convert raw status to normalized tracker stage level (1 to 4)
  const getStageLevel = (status: ShopOrderStatus): number => {
    if (status === 'cancelled') return 0;
    if (status === 'delivered') return 4;
    if (status === 'out_for_delivery') return 3;
    if (status === 'processing' || status === 'packed') return 2;
    return 1; // pending or confirmed
  };

  const getStatusBadge = (status: ShopOrderStatus) => {
    switch (status) {
      case 'cancelled':
        return { label: 'Cancelled', color: 'bg-rose-100 text-rose-800 border-rose-300' };
      case 'delivered':
        return { label: 'Delivered ✓', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
      case 'out_for_delivery':
        return { label: 'Out for Delivery 🛵', color: 'bg-amber-100 text-amber-800 border-amber-300' };
      case 'packed':
      case 'processing':
        return { label: 'Packing 📦', color: 'bg-blue-100 text-blue-800 border-blue-300' };
      default:
        return { label: 'Order Received', color: 'bg-slate-100 text-slate-800 border-slate-300' };
    }
  };

  const activeOrdersCount = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length;
  const wonGiftsCount = customerBills.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="relative bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-3xl my-auto overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-slate-950 via-purple-950 to-slate-900 text-white p-4 sm:p-5 flex items-center justify-between gap-3 border-b border-purple-500/20 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white font-black text-lg shrink-0 shadow-md shadow-purple-900/40 border border-purple-300/30">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-white truncate">
                  {customer.name || `Customer +91 ${customer.whatsappNumber.slice(0, 5)}...`}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-purple-400/20 border border-purple-300/30 text-purple-200 text-[10px] font-black uppercase tracking-wider">
                  Verified Member
                </span>
              </div>
              <p className="text-xs text-purple-200/80 truncate">
                +91 {customer.whatsappNumber} • {customer.points || 0} SS Coins (₹{(((customer.points || 0) / 1000) * 100).toFixed(2)})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Unified 4-Tab Navigation */}
        <div className="grid grid-cols-4 bg-slate-100 border-b border-slate-200 text-xs font-bold p-1 gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`py-2.5 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-white text-purple-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4 text-purple-600 shrink-0" />
            <span className="truncate">1. Account & Address</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`py-2.5 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">2. Track Orders</span>
            {activeOrdersCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[9px] flex items-center justify-center font-bold">
                {activeOrdersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rewards')}
            className={`py-2.5 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'rewards'
                ? 'bg-white text-pink-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Gift className="w-4 h-4 text-pink-600 shrink-0" />
            <span className="truncate">3. Rewards History</span>
            {wonGiftsCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-pink-600 text-white text-[9px] flex items-center justify-center font-bold">
                {wonGiftsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('support')}
            className={`py-2.5 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'support'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Headphones className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="truncate">4. Customer Hub</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {/* ======================================================== */}
          {/* TAB 1: ACCOUNT & DELIVERY ADDRESS */}
          {/* ======================================================== */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {/* Notifications */}
              {successMsg && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-bold flex items-center gap-2 animate-fadeIn">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Personal Details */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-purple-600" />
                  <span>Personal Details (தனிப்பட்ட விவரங்கள்)</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name (முழு பெயர்)
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Anand Kumar"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address (மின்னஞ்சல் - விருப்பத்தேர்வு)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. anand@gmail.com"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      WhatsApp Mobile Number (வாட்ஸ்அப் எண்)
                    </label>
                    <div className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-700 flex items-center justify-between">
                      <span>+91 {customer.whatsappNumber}</span>
                      <span className="text-[10px] text-slate-500 font-normal">Registered ID</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Account Password (கடவுச்சொல்)
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min 3 characters"
                        className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-purple-500 focus:outline-none font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Delivery Address */}
              <div className="p-4 sm:p-5 rounded-2xl bg-purple-50/50 border border-purple-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-purple-950 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-purple-600" />
                    <span>Store Delivery Address (மளிகை டெலிவரி முகவரி)</span>
                  </h4>
                  <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                    2-Hr Express Delivery
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {(['home', 'work', 'other'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setAddressType(type)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize flex items-center gap-1.5 transition-all cursor-pointer ${
                        addressType === type
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {type === 'home' && <Home className="w-3.5 h-3.5" />}
                      {type === 'work' && <Briefcase className="w-3.5 h-3.5" />}
                      {type === 'other' && <Building className="w-3.5 h-3.5" />}
                      <span>{type}</span>
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Door No., Building & Street (கதவு எண் & தெரு பெயர்)
                  </label>
                  <textarea
                    rows={2}
                    value={doorAndStreet}
                    onChange={(e) => setDoorAndStreet(e.target.value)}
                    placeholder="e.g. Flat 3B, Sri Vignesh Apartments, Main Road"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-purple-500 focus:outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Area / Locality (பகுதி)
                    </label>
                    <input
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="e.g. Vadapalani / Kodambakkam"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      City / Town (நகரம்)
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Chennai"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Pincode (அஞ்சல் குறியீடு)
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="600026"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-purple-500 focus:outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out Account (வெளியேறு)</span>
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full sm:w-auto px-7 py-3 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-purple-300 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Saving Changes...' : 'Save Profile & Address (சேமிக்கவும்)'}</span>
                </button>
              </div>
            </form>
          )}

          {/* ======================================================== */}
          {/* TAB 2: LIVE ORDERS & TRACKING */}
          {/* ======================================================== */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-emerald-600" />
                    <span>My Store Orders & Live Delivery Tracking</span>
                  </h4>
                  <p className="text-xs text-slate-500">
                    Track your SS Super Market grocery delivery status in real-time.
                  </p>
                </div>
                {onOpenOnlineShopping && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenOnlineShopping('home');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Shop Store</span>
                  </button>
                )}
              </div>

              {orders.length === 0 ? (
                <div className="p-8 rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto text-2xl">
                    📦
                  </div>
                  <div>
                    <h5 className="text-sm font-black text-slate-800">No Orders Placed Yet</h5>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Order fresh fruits, vegetables, snacks, and daily groceries delivered right to your doorstep within 2 hours!
                    </p>
                  </div>
                  {onOpenOnlineShopping && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenOnlineShopping('home');
                      }}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs shadow-md shadow-emerald-200 transition-all cursor-pointer inline-flex items-center gap-2"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Start Shopping (ஆர்டர் செய்யுங்கள்)</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const badge = getStatusBadge(order.status);
                    const stageLevel = getStageLevel(order.status);

                    return (
                      <div
                        key={order.id}
                        className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4"
                      >
                        {/* Order Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-xs sm:text-sm text-slate-900">
                                #{order.id}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyText(order.id, order.id)}
                                className="text-slate-400 hover:text-slate-700"
                                title="Copy Order ID"
                              >
                                {copiedId === order.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Placed on {new Date(order.createdAt).toLocaleString()} • {order.items.length} items
                            </p>
                          </div>

                          <div className="flex items-center gap-2 self-start sm:self-center">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-black border ${badge.color}`}>
                              {badge.label}
                            </span>
                            <span className="font-mono font-black text-slate-900 text-sm">
                              ₹{order.totalAmount.toFixed(2)}
                            </span>
                          </div>
                        </div>

                        {/* Visual 4-Step Progress Tracker */}
                        {order.status !== 'cancelled' && (
                          <div className="py-2 px-1">
                            <div className="grid grid-cols-4 gap-2 text-center relative">
                              <div className="flex flex-col items-center">
                                <div
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                    stageLevel >= 1
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'bg-slate-200 text-slate-500'
                                  }`}
                                >
                                  1
                                </div>
                                <span className="text-[10px] font-bold text-slate-700 mt-1">Confirmed</span>
                              </div>

                              <div className="flex flex-col items-center">
                                <div
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                    stageLevel >= 2
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'bg-slate-200 text-slate-500'
                                  }`}
                                >
                                  2
                                </div>
                                <span className="text-[10px] font-bold text-slate-700 mt-1">Packed</span>
                              </div>

                              <div className="flex flex-col items-center">
                                <div
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                    stageLevel >= 3
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'bg-slate-200 text-slate-500'
                                  }`}
                                >
                                  3
                                </div>
                                <span className="text-[10px] font-bold text-slate-700 mt-1">On the Way</span>
                              </div>

                              <div className="flex flex-col items-center">
                                <div
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                    stageLevel >= 4
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'bg-slate-200 text-slate-500'
                                  }`}
                                >
                                  ✓
                                </div>
                                <span className="text-[10px] font-bold text-slate-700 mt-1">Delivered</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Items list preview */}
                        <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1">
                          <p className="font-bold text-slate-700">Items Ordered:</p>
                          <p className="text-slate-600 truncate">
                            {order.items.map((i) => `${i.product.name} (x${i.quantity})`).join(', ')}
                          </p>
                          <p className="text-[11px] text-slate-500 pt-1">
                            Delivery to: {order.shippingAddress || customer.address || 'Address on file'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: REWARDS HISTORY & WON PRIZES */}
          {/* ======================================================== */}
          {activeTab === 'rewards' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-pink-600" />
                    <span>Rewards & Prizes History ({customerBills.length} Gifts)</span>
                  </h4>
                  <p className="text-xs text-slate-500">
                    All gifts won from SS Super Market Scratch Card and loyalty redemptions.
                  </p>
                </div>
              </div>

              {/* Vouchers and bills */}
              {customerBills.length === 0 && cashVouchers.length === 0 ? (
                <div className="p-8 rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center mx-auto text-2xl">
                    🎟️
                  </div>
                  <div>
                    <h5 className="text-sm font-black text-slate-800">No Rewards Claimed Yet</h5>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Scratch store bills of ₹99+ to win guaranteed gold coins, kitchen appliances, and cash discounts!
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Won Scratch Gifts */}
                  {customerBills.map((bill, index) => {
                    const token = `SS-${bill.billNumber}-${bill.prize.id.slice(0, 4).toUpperCase()}`;
                    return (
                      <div
                        key={`bill-${bill.billNumber}-${index}`}
                        className="p-4 rounded-2xl bg-white border border-pink-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-pink-300 transition-all"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center font-bold text-lg shrink-0">
                            🎁
                          </div>
                          <div className="min-w-0">
                            <h5 className="text-sm font-black text-slate-900 truncate">
                              {bill.prize.name}
                            </h5>
                            <p className="text-xs text-pink-700 font-bold">
                              Bill #{bill.billNumber} • ₹{bill.billAmount}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Won on {new Date(bill.redeemedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-center">
                          <button
                            type="button"
                            onClick={() => {
                              const text = encodeURIComponent(
                                `🎁 *SS Super Market Claim* 🎁\nPrize: ${bill.prize.name}\nBill #${bill.billNumber}\nToken: ${token}`
                              );
                              window.open(`https://wa.me/91${STORE_WHATSAPP_NUMBER}?text=${text}`, '_blank');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Claim on WhatsApp</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Cash Vouchers */}
                  {cashVouchers.map((voucher) => (
                    <div
                      key={voucher.id}
                      className="p-4 rounded-2xl bg-white border border-amber-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-lg shrink-0">
                          💰
                        </div>
                        <div className="min-w-0">
                          <h5 className="text-sm font-black text-slate-900">
                            ₹{voucher.cashAmount} Cash Discount Voucher
                          </h5>
                          <p className="text-xs font-mono font-bold text-amber-800">
                            Code: {voucher.code}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Redeemed with {voucher.pointsRedeemed} SS Coins
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          voucher.status === 'used'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}
                      >
                        {voucher.status === 'used' ? 'Redeemed ✓' : 'Active Voucher'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 4: CUSTOMER HUB SERVICES & SUPPORT */}
          {/* ======================================================== */}
          {activeTab === 'support' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <Headphones className="w-4 h-4 text-blue-600" />
                  <span>24/7 Customer Care & Hub Services (உதவி மையம்)</span>
                </h4>
                <p className="text-xs text-slate-500">
                  Direct support for grocery deliveries, billing questions, and scratch card gifts.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* 1. WhatsApp Support */}
                <a
                  href={`https://wa.me/91${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    `Hello SS Super Market Team, I need assistance with my account (+91 ${customer.whatsappNumber}).`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 hover:border-emerald-300 transition-all flex items-start gap-3 group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-emerald-950 group-hover:text-emerald-700 transition-colors">
                      WhatsApp Customer Care
                    </h5>
                    <p className="text-xs font-mono font-bold text-emerald-800 mt-0.5">
                      +91 72993 99199
                    </p>
                    <p className="text-[11px] text-emerald-700 mt-1">
                      Instant reply for bill disputes, prize deliveries & orders.
                    </p>
                  </div>
                </a>

                {/* 2. Direct Phone Call */}
                <a
                  href={`tel:+91${STORE_CALL_NUMBER}`}
                  className="p-4 rounded-2xl bg-blue-50 border border-blue-200 hover:border-blue-300 transition-all flex items-start gap-3 group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-blue-950 group-hover:text-blue-700 transition-colors">
                      Direct Store Helpline
                    </h5>
                    <p className="text-xs font-mono font-bold text-blue-800 mt-0.5">
                      +91 72993 99199
                    </p>
                    <p className="text-[11px] text-blue-700 mt-1">
                      Call our billing & delivery counter directly.
                    </p>
                  </div>
                </a>

                {/* 3. Google Review (Hidden once 1-time review is completed) */}
                {!(customer.hasGivenReview || customer.completedTasks?.googleReview || hasCustomerGivenReview(customer.whatsappNumber)) && (
                  <div
                    onClick={() => {
                      onClose();
                      onOpenGoogleReview?.();
                    }}
                    className="p-4 rounded-2xl bg-amber-50 border border-amber-200 hover:border-amber-300 transition-all flex items-start gap-3 group cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Star className="w-5 h-5 fill-white" />
                    </div>
                    <div>
                      <h5 className="text-xs font-black text-amber-950 group-hover:text-amber-700 transition-colors">
                        Rate on Google (+50 SS Coins)
                      </h5>
                      <p className="text-xs text-amber-800 mt-0.5 font-bold">
                        5★ Official Google Review
                      </p>
                      <p className="text-[11px] text-amber-700 mt-1">
                        Share your store experience & earn 50 instant SS Coins!
                      </p>
                    </div>
                  </div>
                )}

                {/* 4. Store Hours & Location */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-slate-900">
                      Store Hours & Address
                    </h5>
                    <p className="text-xs text-slate-700 mt-0.5 font-bold">
                      Open Daily: 7:00 AM – 10:00 PM
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      SS Super Market, Main Road, Chennai.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
