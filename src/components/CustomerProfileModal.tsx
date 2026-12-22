import React, { useState, useEffect } from 'react';
import { CustomerAccount, ShopOrder, ShopOrderStatus } from '../types';
import { getStoredOrders, createInitialDemoOrders } from '../utils/shopEngine';
import { CustomerOrderHistoryTracking } from './CustomerOrderHistoryTracking';
import {
  User,
  Phone,
  MapPin,
  Lock,
  Wallet,
  Gift,
  ShieldCheck,
  LogOut,
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  Calendar,
  Sparkles,
  Award,
  Truck,
  Package,
  Clock,
  ChevronRight,
  ExternalLink,
  MessageCircle,
  Copy,
  Check,
  ShoppingBag,
  ArrowRight,
  RefreshCw
} from 'lucide-react';

interface CustomerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerAccount;
  onLogout: () => void;
  onOpenWallet: () => void;
  onOpenAdmin?: () => void;
  onOpenHistory?: () => void;
  onOpenOnlineShopping?: (initialTab?: 'home' | 'catalogue' | 'orders' | 'sell' | 'profile') => void;
}

export const CustomerProfileModal: React.FC<CustomerProfileModalProps> = ({
  isOpen,
  onClose,
  customer,
  onLogout,
  onOpenWallet,
  onOpenAdmin,
  onOpenHistory,
  onOpenOnlineShopping
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load customer orders and listen for changes
  const loadOrders = () => {
    const list = getStoredOrders(customer.whatsappNumber);
    setOrders(list);
  };

  useEffect(() => {
    if (!isOpen) return;
    loadOrders();

    const handleOrdersChange = () => {
      loadOrders();
    };

    window.addEventListener('storage', handleOrdersChange);
    window.addEventListener('ss_shop_orders_changed', handleOrdersChange);

    return () => {
      window.removeEventListener('storage', handleOrdersChange);
      window.removeEventListener('ss_shop_orders_changed', handleOrdersChange);
    };
  }, [isOpen, customer.whatsappNumber]);

  if (!isOpen) return null;

  const cashValue = ((customer.points / 1000) * 100).toFixed(2);

  // Convert raw status to normalized tracker stage level (1 to 4)
  const getStageLevel = (status: ShopOrderStatus): number => {
    if (status === 'cancelled') return 0;
    if (status === 'delivered') return 4;
    if (status === 'out_for_delivery') return 3;
    if (status === 'processing' || status === 'packed') return 2;
    return 1; // pending or confirmed
  };

  // Status badge visual metadata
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

  const handleCopyOrderId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleWhatsAppTracking = (order: ShopOrder, e: React.MouseEvent) => {
    e.stopPropagation();
    const cleanPhone = customer.whatsappNumber.replace(/[^0-9]/g, '');
    const text = encodeURIComponent(
      `🛍️ *SS SUPER MARKET - ஆர்டர் லைவ் டிராக்கிங் உதவி* 🛍️\n\n` +
      `வணக்கம்! எனது ஆன்லைன் ஆர்டர் நிலையை அறிய விரும்புகிறேன்:\n\n` +
      `📦 *Order ID:* ${order.id}\n` +
      `👤 *பெயர்:* ${order.customerName}\n` +
      `📱 *மொபைல்:* +91 ${cleanPhone}\n` +
      `💰 *தொகை:* ₹${order.totalAmount} (${order.paymentMethod === 'cod' ? 'COD' : 'Paid'})\n` +
      `⏰ *டெலிவரி நேரம்:* ${order.deliverySlot}\n\n` +
      `நேரலை நிலை குறித்து தகவல் தருமாறு கேட்டுக்கொள்கிறேன். நன்றி!\n` +
      `Store: sssmart.in | Support: 72993 99199`
    );
    window.open(`https://wa.me/917299399199?text=${text}`, '_blank');
  };

  const activeOrders = orders.filter((o) => o.orderStatus !== 'delivered' && o.orderStatus !== 'cancelled');
  const displayedOrders = activeOrders.length > 0 ? activeOrders : orders.slice(0, 2);

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 backdrop-blur-xs animate-fadeIn">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 animate-scaleUp flex flex-col max-h-[90vh]">
          {/* Header with gradient banner */}
          <div className="relative bg-gradient-to-r from-pink-600 via-fuchsia-600 to-amber-500 p-5 text-white shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors cursor-pointer"
              title="Close Profile"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-white text-fuchsia-700 flex items-center justify-center font-black text-2xl shadow-md border-2 border-white/40 shrink-0">
                {customer.name ? customer.name.charAt(0).toUpperCase() : <User className="w-7 h-7 text-fuchsia-600" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-black text-white leading-tight truncate">
                    {customer.name || 'Valued Member'}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-xs">
                    VIP Member
                  </span>
                </div>
                <p className="text-xs text-white/90 font-mono mt-0.5 flex items-center gap-1">
                  <Phone className="w-3 h-3 text-amber-200" />
                  <span>+91 {customer.whatsappNumber}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Profile Content Body */}
          <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
            {/* Points & Wallet Quick Strip */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 flex items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-amber-900 uppercase tracking-wide">
                    Wallet Cash Balance
                  </p>
                  <p className="text-sm sm:text-base font-black text-slate-900 font-mono leading-tight">
                    ₹{cashValue} <span className="text-xs font-bold text-amber-700 font-sans">({customer.points} SS Coins)</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWallet();
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-xs transition-colors cursor-pointer shrink-0"
              >
                Open Wallet
              </button>
            </div>

            {/* NEW: TRACK MY ORDERS SECTION */}
            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-fuchsia-600 to-pink-600 text-white flex items-center justify-center shadow-xs shrink-0">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="text-xs sm:text-sm font-black text-slate-900">
                        Track My Orders
                      </h4>
                      <span className="text-[10px] font-bold text-fuchsia-700 bg-fuchsia-50 px-2 py-0.5 rounded-full border border-fuchsia-200">
                        ஆன்லைன் ஆர்டர்கள்
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Current online shopping order status &amp; delivery
                    </p>
                  </div>
                </div>

                {orders.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsTrackingModalOpen(true)}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-fuchsia-50 text-[#E6007E] font-bold text-xs flex items-center gap-0.5 transition-colors cursor-pointer border border-slate-200 shadow-2xs"
                  >
                    <span>All ({orders.length})</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Order Cards List */}
              {displayedOrders.length > 0 ? (
                <div className="space-y-3">
                  {displayedOrders.map((order) => {
                    const stage = getStageLevel(order.orderStatus);
                    const statusMeta = getStatusBadge(order.orderStatus);

                    return (
                      <div
                        key={order.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-2.5 transition-all hover:border-fuchsia-200"
                      >
                        {/* Order Header: ID, Date & Status Badge */}
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 font-mono text-xs font-black text-slate-900">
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
                              • {new Date(order.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </span>
                          </div>

                          <div className={`px-2 py-0.5 rounded-full text-[10px] border flex items-center gap-1.5 shadow-2xs ${statusMeta.badgeClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                            <span>{statusMeta.label}</span>
                          </div>
                        </div>

                        {/* Visual 4-Stage Step Tracker (Placed -> Processing -> Shipped -> Delivered) */}
                        <div className="py-1">
                          <div className="flex items-center justify-between relative px-2">
                            {/* Background Track Line */}
                            <div className="absolute left-6 right-6 top-3 h-0.5 bg-slate-200 -z-0" />
                            {/* Active Filled Track Line */}
                            <div
                              className="absolute left-6 top-3 h-0.5 bg-gradient-to-r from-fuchsia-500 to-emerald-500 transition-all duration-500 -z-0"
                              style={{ width: `${Math.max(0, Math.min(80, (stage - 1) * 26.6))}%` }}
                            />

                            {[
                              { step: 1, label: 'Placed', icon: Package },
                              { step: 2, label: 'Processing', icon: Clock },
                              { step: 3, label: 'Shipped', icon: Truck },
                              { step: 4, label: 'Delivered', icon: CheckCircle2 }
                            ].map((node) => {
                              const isPassed = stage >= node.step;
                              const isCurrent = stage === node.step;
                              const NodeIcon = node.icon;

                              return (
                                <div key={node.step} className="flex flex-col items-center z-10">
                                  <div
                                    className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                                      isCurrent
                                        ? 'bg-[#E6007E] text-white shadow-md ring-3 ring-pink-100 scale-110'
                                        : isPassed
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-white text-slate-400 border border-slate-300'
                                    }`}
                                  >
                                    <NodeIcon className="w-3 h-3" />
                                  </div>
                                  <span
                                    className={`text-[9px] font-bold mt-1 leading-none ${
                                      isCurrent
                                        ? 'text-[#E6007E]'
                                        : isPassed
                                        ? 'text-slate-800'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    {node.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Order Summary: Items, Total Amount, Delivery Slot */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                          <div className="truncate max-w-[200px] sm:max-w-[240px]">
                            <span className="text-slate-500 text-[11px] font-medium">
                              {order.items.length} items:
                            </span>{' '}
                            <span className="font-bold text-slate-800 text-[11px]">
                              {order.items.map((i) => i.productName.split(' ')[0]).slice(0, 2).join(', ')}
                              {order.items.length > 2 ? ` +${order.items.length - 2} more` : ''}
                            </span>
                          </div>
                          <span className="font-mono font-black text-slate-900 text-sm">
                            ₹{order.totalAmount}
                          </span>
                        </div>

                        {/* Action Buttons: Full Live Track & WhatsApp Status */}
                        <div className="pt-1 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setIsTrackingModalOpen(true)}
                            className="flex-1 py-1.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs active:scale-95"
                          >
                            <Truck className="w-3.5 h-3.5 text-fuchsia-400" />
                            <span>Track Live Status</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleWhatsAppTracking(order, e)}
                            className="py-1.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer active:scale-95"
                            title="Chat with SS delivery team on WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                            <span>WhatsApp</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Empty Orders State */
                <div className="p-4 rounded-xl bg-white border border-dashed border-slate-200 text-center space-y-2">
                  <div className="w-10 h-10 rounded-2xl bg-fuchsia-50 text-[#E6007E] flex items-center justify-center mx-auto">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-800">
                    No active online orders right now
                  </p>
                  <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                    Order fresh groceries from SS Super Market with 2-hour express delivery!
                  </p>
                  <div className="pt-1 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenOnlineShopping?.('home');
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-[#E6007E] hover:bg-[#d00072] text-white font-black text-xs transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Shop Groceries Now</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Member Details List */}
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-fuchsia-600" />
                  <span>Membership Tier:</span>
                </span>
                <span className="font-bold text-slate-800">SS Platinum Club</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-pink-600" />
                  <span>Total Scratches:</span>
                </span>
                <span className="font-bold text-slate-800">{customer.scratchCount || 0} முறை</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Security PIN:</span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-800">
                    {showPassword ? customer.password : '••••'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                    title="Toggle PIN"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {customer.address && (
                <div className="flex items-start justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 gap-2">
                  <span className="text-slate-500 font-medium flex items-center gap-1.5 shrink-0">
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                    <span>Address:</span>
                  </span>
                  <span className="font-semibold text-slate-800 text-right truncate max-w-[220px]">
                    {customer.address} {customer.pincode ? `- ${customer.pincode}` : ''}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Member Since:</span>
                </span>
                <span className="font-medium text-slate-600">
                  {customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : 'Active'}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              {orders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsTrackingModalOpen(true)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 text-blue-700 font-bold text-xs border border-blue-200 transition-colors cursor-pointer"
                >
                  <Truck className="w-4 h-4 text-blue-600" />
                  <span>View All Online Orders &amp; Live Tracking ({orders.length})</span>
                </button>
              )}

              {onOpenHistory && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenHistory();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-pink-50 hover:bg-pink-100 text-[#E6007E] font-bold text-xs border border-pink-200 transition-colors cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  <span>View My Scratch Cards &amp; Prizes</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of Account (வெளியேறு)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full Customer Order Tracking & History Modal */}
      {isTrackingModalOpen && (
        <CustomerOrderHistoryTracking
          customer={customer}
          isModal={true}
          onClose={() => setIsTrackingModalOpen(false)}
          onOpenShopping={() => {
            setIsTrackingModalOpen(false);
            onClose();
            onOpenOnlineShopping?.('home');
          }}
        />
      )}
    </>
  );
};
