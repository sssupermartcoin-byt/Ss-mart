import React, { useState, useEffect } from 'react';
import {
  User,
  Phone,
  Mail,
  MapPin,
  Edit3,
  Save,
  CheckCircle2,
  Gift,
  Coins,
  ShieldCheck,
  Award,
  Sparkles,
  ArrowRight,
  Truck,
  Package,
  Clock,
  ChevronRight,
  Copy,
  Check,
  ShoppingBag,
  MessageCircle
} from 'lucide-react';
import { CustomerAccount, ShopOrder, ShopOrderStatus, AdminUser } from '../../types';
import { updateCustomerProfile } from '../../utils/prizeEngine';
import { getStoredOrders } from '../../utils/shopEngine';
import { BecomeStaffSection } from '../staff/BecomeStaffSection';
import { StaffWorkspaceModal } from '../staff/StaffWorkspaceModal';

interface ShoppingProfileTabProps {
  customer: CustomerAccount | null;
  onUpdateCustomer: (updated: CustomerAccount) => void;
  onOpenOrders: () => void;
  onBackToDashboard: () => void;
  onOpenLogin?: () => void;
}

export const ShoppingProfileTab: React.FC<ShoppingProfileTabProps> = ({
  customer,
  onUpdateCustomer,
  onOpenOrders,
  onBackToDashboard,
  onOpenLogin
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(customer?.name || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [doorAndStreet, setDoorAndStreet] = useState(customer?.address || '');
  const [area, setArea] = useState(customer?.area || '');
  const [city, setCity] = useState(customer?.city || 'Chennai');
  const [pincode, setPincode] = useState(customer?.pincode || '');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeStaffWorkspaceUser, setActiveStaffWorkspaceUser] = useState<AdminUser | null>(null);

  const phone = customer?.whatsappNumber || '';

  // Load customer orders and auto-sync
  useEffect(() => {
    if (!phone) return;
    const load = () => {
      setOrders(getStoredOrders(phone));
    };
    load();

    window.addEventListener('storage', load);
    window.addEventListener('ss_shop_orders_changed', load);
    return () => {
      window.removeEventListener('storage', load);
      window.removeEventListener('ss_shop_orders_changed', load);
    };
  }, [phone]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) {
      if (onOpenLogin) onOpenLogin();
      return;
    }
    setErrorMsg(null);

    const res = updateCustomerProfile(phone, {
      name,
      email,
      address: doorAndStreet,
      area,
      city,
      pincode
    });

    if (res.success && res.account) {
      onUpdateCustomer(res.account);
      setIsEditing(false);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } else {
      setErrorMsg(res.error || 'Failed to update profile. Please try again.');
    }
  };

  const handleCopyOrderId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleWhatsAppTracking = (order: ShopOrder, e: React.MouseEvent) => {
    e.stopPropagation();
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const text = encodeURIComponent(
      `🛍️ *SS SUPER MARKET - ஆர்டர் லைவ் டிராக்கிங் உதவி* 🛍️\n\n` +
      `வணக்கம்! எனது ஆன்லைன் ஆர்டர் நிலையை அறிய விரும்புகிறேன்:\n\n` +
      `📦 *Order ID:* ${order.id}\n` +
      `👤 *பெயர்:* ${order.customerName}\n` +
      `📱 *மொபைல்:* +91 ${cleanPhone}\n` +
      `💰 *தொகை:* ₹${order.totalAmount}\n` +
      `⏰ *டெலிவரி நேரம்:* ${order.deliverySlot}\n\n` +
      `நேரலை நிலை குறித்து தகவல் தருமாறு கேட்டுக்கொள்கிறேன். நன்றி!\n` +
      `Store: sssmart.in | Support: 72993 99199`
    );
    window.open(`https://wa.me/917299399199?text=${text}`, '_blank');
  };

  const getStageLevel = (status: ShopOrderStatus): number => {
    if (status === 'cancelled') return 0;
    if (status === 'delivered') return 4;
    if (status === 'out_for_delivery') return 3;
    if (status === 'processing' || status === 'packed') return 2;
    return 1;
  };

  const getStatusBadge = (status: ShopOrderStatus) => {
    switch (status) {
      case 'cancelled':
        return {
          label: 'Cancelled (ரத்து)',
          badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
          dotClass: 'bg-rose-500'
        };
      case 'delivered':
        return {
          label: 'Delivered (சேர்ந்தது)',
          badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          dotClass: 'bg-emerald-500'
        };
      case 'out_for_delivery':
        return {
          label: 'Shipped / Out for Delivery (வழியில் உள்ளது)',
          badgeClass: 'bg-amber-50 text-amber-900 border-amber-300 font-black',
          dotClass: 'bg-amber-500 animate-ping'
        };
      case 'processing':
      case 'packed':
        return {
          label: 'Processing (தயாராகிறது)',
          badgeClass: 'bg-blue-50 text-blue-800 border-blue-200 font-bold',
          dotClass: 'bg-blue-500 animate-pulse'
        };
      case 'pending':
      case 'confirmed':
      default:
        return {
          label: 'Order Placed (பெறப்பட்டது)',
          badgeClass: 'bg-purple-50 text-purple-800 border-purple-200 font-bold',
          dotClass: 'bg-purple-500'
        };
    }
  };

  const activeOrders = orders.filter((o) => o.orderStatus !== 'delivered' && o.orderStatus !== 'cancelled');
  const displayedOrders = activeOrders.length > 0 ? activeOrders : orders.slice(0, 2);

  return (
    <div className="w-full flex flex-col gap-5 text-left max-w-3xl mx-auto">
      {/* Guest Login Promotion Card if not logged in */}
      {!customer && (
        <div className="bg-gradient-to-r from-[#E6007E] via-rose-600 to-amber-500 text-white rounded-3xl p-6 sm:p-7 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-2xl shrink-0">
              👤
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black leading-tight flex items-center gap-2">
                <span>வாடிக்கையாளர் உள்நுழைவு</span>
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-bold">
                  Customer Login
                </span>
              </h3>
              <p className="text-xs text-white/90 font-medium mt-1">
                Log in to view saved delivery addresses, scratch cards, loyalty rewards &amp; order history.
              </p>
            </div>
          </div>
          <button
            type="button"
            id="btn-profile-login-prompt"
            onClick={onOpenLogin}
            className="px-5 py-2.5 rounded-xl bg-white text-[#E6007E] hover:bg-rose-50 font-black text-xs shadow-md transition-all shrink-0 cursor-pointer active:scale-95"
          >
            Login / Sign In (உள்நுழைக)
          </button>
        </div>
      )}

      {/* Header Profile Summary Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-7 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#E6007E] to-rose-500 text-white flex items-center justify-center font-black text-2xl shadow-md shrink-0">
              {name ? name.charAt(0).toUpperCase() : '👤'}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-xl font-black text-slate-900">
                  {name || 'SS Customer'}
                </h2>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Verified Member
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>+91 {phone}</span>
              </p>
              {email && (
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{email}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isEditing ? (
              <button
                type="button"
                id="btn-edit-profile"
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                <span>Edit Profile (விவரங்களை மாற்று)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {savedSuccess && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>சுயவிவரம் மற்றும் முகவரி வெற்றிகரமாக புதுப்பிக்கப்பட்டது! (Profile details saved successfully)</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* BECOME STAFF SECTION (Recruitment, Pending Approval & Enabled Staff Portal) */}
      <BecomeStaffSection
        customer={customer}
        onOpenStaffWorkspace={(staff) => setActiveStaffWorkspaceUser(staff)}
        onOpenLogin={onOpenLogin}
      />

      {/* TRACK MY ORDERS SECTION */}
      {customer && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-7 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-fuchsia-100 text-[#E6007E] flex items-center justify-center font-bold">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-slate-900">
                    Track My Orders
                  </h3>
                  <span className="text-[10px] font-bold text-fuchsia-700 bg-fuchsia-50 px-2 py-0.5 rounded-full border border-fuchsia-200">
                    ஆன்லைன் ஆர்டர்கள்
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  Live status of current online shopping orders (Processing, Shipped, Delivered)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenOrders}
              className="px-3 py-1.5 rounded-xl bg-fuchsia-50 hover:bg-fuchsia-100 text-[#E6007E] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer border border-fuchsia-100"
            >
              <span>All Orders ({orders.length})</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Orders list or empty state */}
          {displayedOrders.length > 0 ? (
            <div className="space-y-3.5">
              {displayedOrders.map((order) => {
                const stage = getStageLevel(order.orderStatus);
                const statusMeta = getStatusBadge(order.orderStatus);

                return (
                  <div
                    key={order.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-all space-y-3"
                  >
                    {/* Header Row: ID, Date & Badge */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 font-mono text-xs font-black text-slate-900">
                        <span>#{order.id}</span>
                        <button
                          type="button"
                          onClick={(e) => handleCopyOrderId(order.id, e)}
                          className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                          title="Copy Order ID"
                        >
                          {copiedId === order.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <span className="text-[10px] text-slate-400 font-sans font-medium">
                          • {new Date(order.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className={`px-2.5 py-0.5 rounded-full text-xs font-bold border flex items-center gap-1.5 shadow-2xs ${statusMeta.badgeClass}`}>
                        <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
                        <span>{statusMeta.label}</span>
                      </div>
                    </div>

                    {/* Visual 4-Stage Progress Tracker */}
                    <div className="py-1">
                      <div className="flex items-center justify-between relative px-3">
                        <div className="absolute left-8 right-8 top-3.5 h-1 bg-slate-200 -z-0" />
                        <div
                          className="absolute left-8 top-3.5 h-1 bg-gradient-to-r from-fuchsia-500 to-emerald-500 transition-all duration-500 -z-0"
                          style={{ width: `${Math.max(0, Math.min(84, (stage - 1) * 28))}%` }}
                        />

                        {[
                          { step: 1, label: 'Placed', sub: 'பெறப்பட்டது', icon: Package },
                          { step: 2, label: 'Processing', sub: 'தயாராகிறது', icon: Clock },
                          { step: 3, label: 'Shipped', sub: 'வழியில்', icon: Truck },
                          { step: 4, label: 'Delivered', sub: 'சேர்ந்தது', icon: CheckCircle2 }
                        ].map((node) => {
                          const isPassed = stage >= node.step;
                          const isCurrent = stage === node.step;
                          const NodeIcon = node.icon;

                          return (
                            <div key={node.step} className="flex flex-col items-center z-10">
                              <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                                  isCurrent
                                    ? 'bg-[#E6007E] text-white shadow-md ring-4 ring-pink-100 scale-110'
                                    : isPassed
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-white text-slate-400 border border-slate-300'
                                }`}
                              >
                                <NodeIcon className="w-3.5 h-3.5" />
                              </div>
                              <span
                                className={`text-[10px] font-black mt-1 leading-none ${
                                  isCurrent
                                    ? 'text-[#E6007E]'
                                    : isPassed
                                    ? 'text-slate-800'
                                    : 'text-slate-400'
                                }`}
                              >
                                {node.label}
                              </span>
                              <span className="text-[9px] text-slate-400 leading-none mt-0.5">
                                {node.sub}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Summary: Items, Total, Delivery Address */}
                    <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
                      <div className="truncate max-w-[260px] sm:max-w-md">
                        <span className="text-slate-500 font-medium">
                          {order.items.length} items:
                        </span>{' '}
                        <span className="font-bold text-slate-800">
                          {order.items.map((i) => i.productName.split(' ')[0]).slice(0, 3).join(', ')}
                          {order.items.length > 3 ? ` +${order.items.length - 3} more` : ''}
                        </span>
                      </div>
                      <span className="font-mono font-black text-slate-900 text-base">
                        ₹{order.totalAmount}
                      </span>
                    </div>

                    {/* Action buttons */}
                    <div className="pt-1 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onOpenOrders}
                        className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs active:scale-95"
                      >
                        <Truck className="w-4 h-4 text-fuchsia-400" />
                        <span>Track Live Status &amp; Full Details</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleWhatsAppTracking(order, e)}
                        className="py-2 px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-95"
                        title="Chat with SS delivery team on WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4 text-emerald-600" />
                        <span>WhatsApp Status</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-fuchsia-50 text-[#E6007E] flex items-center justify-center mx-auto">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                No active online orders right now
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Order fresh groceries, rice, spices and home essentials from SS Super Market with 2-hour express delivery!
              </p>
            </div>
          )}
        </div>
      )}

      {/* Profile & Address Details (View / Edit Form) */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-7">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="text-xl">📋</span>
            <h3 className="text-sm sm:text-base font-black text-slate-900">
              Account & Delivery Address Details
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            {isEditing ? 'Editing Mode' : 'View Mode'}
          </span>
        </div>

        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. Name */}
              <div>
                <label className="block text-xs font-black text-slate-700 mb-1">
                  Customer Full Name (பெயர்) *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="உங்கள் பெயர்"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs text-slate-900"
                />
              </div>

              {/* 2. Phone Number (Read-only ID) */}
              <div>
                <label className="block text-xs font-black text-slate-700 mb-1">
                  WhatsApp Number (வாட்ஸ்அப் எண்)
                </label>
                <input
                  type="text"
                  disabled
                  value={`+91 ${phone}`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 font-mono text-xs cursor-not-allowed"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Username is tied to your WhatsApp account
                </span>
              </div>

              {/* 3. Email ID */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-black text-slate-700 mb-1">
                  Email ID (மின்னஞ்சல் முகவரி)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs text-slate-900"
                />
              </div>

              {/* 4. Address Details: Door/Street */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-black text-slate-700 mb-1">
                  Door No / Flat No & Street (கதவு எண், தெரு பெயர்) *
                </label>
                <input
                  type="text"
                  required
                  value={doorAndStreet}
                  onChange={(e) => setDoorAndStreet(e.target.value)}
                  placeholder="கதவு எண், தெரு பெயர்"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs text-slate-900"
                />
              </div>

              {/* 5. Area / Landmark */}
              <div>
                <label className="block text-xs font-black text-slate-700 mb-1">
                  Area / Landmark (பகுதி / முக்கிய அடையாளம்)
                </label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="எ.கா. பேருந்து நிலையம் அருகில்"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs text-slate-900"
                />
              </div>

              {/* 6. City & Pincode */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-black text-slate-700 mb-1">
                    City (நகரம்)
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-700 mb-1">
                    Pincode (அஞ்சல் குறியீடு)
                  </label>
                  <input
                    type="text"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="600001"
                    maxLength={6}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="btn-save-profile"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#E6007E] to-rose-600 hover:from-[#c8006e] hover:to-rose-700 text-white text-xs font-black shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Profile (சேமிக்கவும்)</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">
                Customer Name (பெயர்)
              </span>
              <p className="font-bold text-slate-900 text-sm">
                {name || <span className="text-slate-400 italic">Not specified</span>}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">
                Phone Number (வாட்ஸ்அப் எண்)
              </span>
              <p className="font-bold text-slate-900 font-mono text-sm">
                +91 {phone}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">
                Email ID (மின்னஞ்சல்)
              </span>
              <p className="font-bold text-slate-900 text-sm">
                {email || <span className="text-slate-400 italic">No email linked</span>}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">
                Pincode (அஞ்சல் குறியீடு)
              </span>
              <p className="font-bold text-slate-900 font-mono text-sm">
                {pincode || <span className="text-slate-400 italic">Not set</span>}
              </p>
            </div>

            <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">
                Complete Delivery Address (முழு டெலிவரி முகவரி)
              </span>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#E6007E] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900 text-sm">
                    {doorAndStreet || area || city ? (
                      `${doorAndStreet ? doorAndStreet + ', ' : ''}${area ? area + ', ' : ''}${city} ${pincode ? '- ' + pincode : ''}`
                    ) : (
                      <span className="text-slate-400 italic">
                        No delivery address configured yet. Click "Edit Profile" to add.
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Rewards & Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-tr from-amber-50 to-orange-50 border border-amber-200 text-amber-950 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-800">
              <Coins className="w-4 h-4 text-amber-600" />
              <span>SS Coins (நாணயங்கள்)</span>
            </div>
            <div className="text-2xl sm:text-3xl font-black mt-2 font-mono text-amber-900">
              {customer?.points || 150} SS Coins
            </div>
            <p className="text-xs text-amber-700 mt-1">
              Worth ₹{(Number(customer?.points || 150) / 10).toFixed(0)} discount on next grocery order
            </p>
          </div>

          <button
            type="button"
            onClick={onBackToDashboard}
            className="mt-3 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-between cursor-pointer"
          >
            <span>Scratch &amp; Win More SS Coins</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-pink-400">
              <Gift className="w-4 h-4" />
              <span>Customer Hub & Services</span>
            </div>
            <h4 className="text-sm font-black mt-2">
              SS Super Market Account Hub
            </h4>
            <p className="text-xs text-slate-400 mt-1">
              Return to bill scratch cards, prize vouchers, and free gift claims.
            </p>
          </div>

          <button
            type="button"
            onClick={onBackToDashboard}
            className="mt-3 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-between cursor-pointer"
          >
            <span>Return to Account Hub</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Staff Workspace Modal for Approved Staff */}
      {activeStaffWorkspaceUser && (
        <StaffWorkspaceModal
          isOpen={!!activeStaffWorkspaceUser}
          onClose={() => setActiveStaffWorkspaceUser(null)}
          staffUser={activeStaffWorkspaceUser}
        />
      )}
    </div>
  );
};
