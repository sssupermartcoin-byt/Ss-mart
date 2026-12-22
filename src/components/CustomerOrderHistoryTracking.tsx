import React, { useState, useEffect, useMemo } from 'react';
import { CustomerAccount, ShopOrder, ShopOrderStatus } from '../types';
import { getStoredOrders, openWhatsAppForOrder } from '../utils/shopEngine';
import {
  Package,
  Clock,
  MapPin,
  CheckCircle2,
  Truck,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Share2,
  Search,
  Filter,
  Sparkles,
  ExternalLink,
  MessageCircle,
  Copy,
  Check,
  PhoneCall,
  ShoppingBag,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  X
} from 'lucide-react';

interface CustomerOrderHistoryTrackingProps {
  customer: CustomerAccount;
  onOpenShopping: () => void;
  onStartScratchAndWin?: (billNo?: string, amount?: number) => void;
  onClose?: () => void;
  isModal?: boolean;
}

// Map order statuses to normalized 4-stage tracking phases
type TrackingStage = 'pending' | 'processing' | 'out_for_delivery' | 'delivered';

export const CustomerOrderHistoryTracking: React.FC<CustomerOrderHistoryTrackingProps> = ({
  customer,
  onOpenShopping,
  onStartScratchAndWin,
  onClose,
  isModal = false
}) => {
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Load orders for this customer
  const loadCustomerOrders = () => {
    const list = getStoredOrders(customer.whatsappNumber);
    setOrders(list);
    // Auto-expand latest order if not set
    if (list.length > 0 && !expandedOrderId) {
      setExpandedOrderId(list[0].id);
    }
  };

  useEffect(() => {
    loadCustomerOrders();

    const handleOrdersChange = () => {
      loadCustomerOrders();
    };

    window.addEventListener('storage', handleOrdersChange);
    window.addEventListener('ss_shop_orders_changed', handleOrdersChange);

    return () => {
      window.removeEventListener('storage', handleOrdersChange);
      window.removeEventListener('ss_shop_orders_changed', handleOrdersChange);
    };
  }, [customer.whatsappNumber]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadCustomerOrders();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleCopyOrderId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(id);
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

  // Calculate current stage name
  const getStageBadge = (status: ShopOrderStatus) => {
    switch (status) {
      case 'cancelled':
        return {
          label: 'Cancelled (ரத்து செய்யப்பட்டது)',
          color: 'bg-rose-100 text-rose-800 border-rose-200',
          dot: 'bg-rose-500'
        };
      case 'delivered':
        return {
          label: 'Delivered (டெலிவரி செய்யப்பட்டது)',
          color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          dot: 'bg-emerald-500'
        };
      case 'out_for_delivery':
        return {
          label: 'Out for Delivery (டெலிவரிக்கு புறப்பட்டது)',
          color: 'bg-amber-100 text-amber-900 border-amber-300',
          dot: 'bg-amber-500 animate-ping'
        };
      case 'processing':
      case 'packed':
        return {
          label: 'Processing / Packed (தயாராகிறது)',
          color: 'bg-blue-100 text-blue-800 border-blue-200',
          dot: 'bg-blue-500 animate-pulse'
        };
      case 'pending':
      case 'confirmed':
      default:
        return {
          label: 'Pending Confirmation (ஆர்டர் பெறப்பட்டது)',
          color: 'bg-purple-100 text-purple-800 border-purple-200',
          dot: 'bg-purple-500'
        };
    }
  };

  // Filtered orders list
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        order.id.toLowerCase().includes(q) ||
        (order.scratchEligibleBillNo && order.scratchEligibleBillNo.toLowerCase().includes(q)) ||
        order.items.some((it) => it.productName.toLowerCase().includes(q) || (it.tamilName && it.tamilName.includes(q)));

      let matchesFilter = true;
      if (statusFilter === 'active') {
        matchesFilter = order.orderStatus !== 'delivered' && order.orderStatus !== 'cancelled';
      } else if (statusFilter === 'delivered') {
        matchesFilter = order.orderStatus === 'delivered';
      } else if (statusFilter === 'cancelled') {
        matchesFilter = order.orderStatus === 'cancelled';
      }

      return matchesSearch && matchesFilter;
    });
  }, [orders, searchQuery, statusFilter]);

  // Order Counts
  const activeCount = orders.filter((o) => o.orderStatus !== 'delivered' && o.orderStatus !== 'cancelled').length;
  const deliveredCount = orders.filter((o) => o.orderStatus === 'delivered').length;

  // Open Direct WhatsApp Tracking Inquiry
  const handleAskWhatsAppTracking = (order: ShopOrder, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const cleanPhone = customer.whatsappNumber.replace(/[^0-9]/g, '');
    const text = encodeURIComponent(
      `🛍️ *SS SUPER MARKET - ஆர்டர் லைவ் டிராக்கிங் உதவி* 🛍️\n\n` +
      `வணக்கம்! எனது ஆன்லைன் ஆர்டர் நிலையை அறிய விரும்புகிறேன்:\n\n` +
      `📦 *Order ID:* ${order.id}\n` +
      `👤 *பெயர்:* ${order.customerName}\n` +
      `📱 *மொபைல்:* +91 ${cleanPhone}\n` +
      `💰 *தொகை:* ₹${order.totalAmount} (${order.paymentMethod === 'cod' ? 'COD' : 'Paid'})\n` +
      `⏰ *தேர்ந்தெடுக்கப்பட்ட நேரம்:* ${order.deliverySlot}\n\n` +
      `டெலிவரி பார்ட்னர் விபரம் & நேரலை நிலை குறித்து தகவல் தருமாறு கேட்டுக்கொள்கிறேன். நன்றி!\n` +
      `Store: sssmart.in | Support: 72993 99199`
    );
    window.open(`https://wa.me/917299399199?text=${text}`, '_blank');
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-5 text-left">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-black text-slate-900 leading-none">
                Order History &amp; Live Tracking
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                sssmart.in
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              ஆன்லைன் ஆர்டர்கள் &amp; நேரலை டெலிவரி கண்காணிப்பு
            </p>
          </div>
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={handleRefresh}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
            title="Refresh Orders"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-600' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onOpenShopping}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Shop New Items</span>
          </button>

          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-left">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Orders
          </span>
          <span className="text-lg font-black text-slate-900 font-mono mt-0.5 block">
            {orders.length}
          </span>
          <span className="text-[10px] text-slate-500 font-medium">மொத்த ஆர்டர்கள்</span>
        </div>

        <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-left">
          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
            <span>In Transit / Active</span>
          </span>
          <span className="text-lg font-black text-amber-900 font-mono mt-0.5 block">
            {activeCount}
          </span>
          <span className="text-[10px] text-amber-700 font-medium">செயலில் உள்ளவை</span>
        </div>

        <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 text-left">
          <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
            Delivered
          </span>
          <span className="text-lg font-black text-emerald-900 font-mono mt-0.5 block">
            {deliveredCount}
          </span>
          <span className="text-[10px] text-emerald-700 font-medium">வெற்றிகரமாக சேர்ந்தவை</span>
        </div>

        <div className="p-3 rounded-2xl bg-fuchsia-50/70 border border-fuchsia-200/80 text-left">
          <span className="text-[10px] font-bold text-fuchsia-700 uppercase tracking-wider block">
            Express Delivery
          </span>
          <span className="text-lg font-black text-fuchsia-900 font-mono mt-0.5 block">
            2 Hours
          </span>
          <span className="text-[10px] text-fuchsia-700 font-medium">மின்னல் வேக டெலிவரி</span>
        </div>
      </div>

      {/* Filter Tabs & Search Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        {/* Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            All Orders ({orders.length})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
              statusFilter === 'active'
                ? 'bg-amber-600 text-white'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
            }`}
          >
            <Truck className="w-3 h-3" />
            <span>Active &amp; In-Transit ({activeCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('delivered')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              statusFilter === 'delivered'
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200'
            }`}
          >
            Delivered ({deliveredCount})
          </button>
        </div>

        {/* Search Box */}
        <div className="relative min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search Order ID / Item..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Orders List / Empty State */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-3xl bg-slate-50/80 border border-dashed border-slate-200 space-y-3">
            <div className="w-14 h-14 rounded-3xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner text-2xl">
              🛍️
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900">
                {orders.length === 0 ? 'No online orders placed yet' : 'No orders matching your search filter'}
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                {orders.length === 0
                  ? 'Order fresh groceries, rice, festival pooja items, and daily staples from SS Super Market with guaranteed 2-hour delivery and scratch card prize eligibility.'
                  : 'Try changing your search keyword or status filter to locate past orders.'}
              </p>
            </div>

            {orders.length === 0 && (
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onOpenShopping}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 text-white font-black text-xs shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Start Online Shopping (sssmart.in)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            const stageLevel = getStageLevel(order.orderStatus);
            const badge = getStageBadge(order.orderStatus);

            return (
              <div
                key={order.id}
                className="rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-xs hover:border-emerald-300 transition-all"
              >
                {/* Order Summary Header Bar */}
                <div
                  onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                  className="p-4 sm:p-5 bg-slate-50/70 hover:bg-slate-100/70 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 select-none"
                >
                  {/* Left: ID, status chip, date */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-black text-slate-900 text-sm sm:text-base">
                        {order.id}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => handleCopyOrderId(order.id, e)}
                        className="p-1 rounded-md hover:bg-white text-slate-400 hover:text-slate-700 transition-colors"
                        title="Copy Order ID"
                      >
                        {copiedId === order.id ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>

                      {/* Live Status Chip */}
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black border ${badge.color}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                        <span>{badge.label}</span>
                      </span>

                      {/* Scratch Eligibility Tag */}
                      {order.scratchEligibleBillNo && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-pink-100 text-[#E6007E] border border-pink-200 flex items-center gap-1">
                          <span>🎟️</span>
                          <span>Scratch: {order.scratchEligibleBillNo}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-500 font-mono flex-wrap">
                      <span>{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      <span>•</span>
                      <span>{order.itemCount} items ({order.items.map((i) => i.productName.split(' ')[0]).slice(0, 2).join(', ')}{order.items.length > 2 ? '...' : ''})</span>
                      <span>•</span>
                      <span className="text-slate-700 font-bold">Slot: {order.deliverySlot}</span>
                    </div>
                  </div>

                  {/* Right: Amount, mode, toggle */}
                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60">
                    <div className="text-left sm:text-right">
                      <span className="text-base sm:text-lg font-black text-slate-900 font-mono">
                        ₹{order.totalAmount}
                      </span>
                      <span className="block text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                        {order.paymentMethod === 'cod' ? 'Cash on Delivery' : order.paymentMethod === 'upi_qr' ? 'UPI Paid' : 'SS Coins Wallet'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => handleAskWhatsAppTracking(order, e)}
                        className="hidden md:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition-colors cursor-pointer"
                        title="Inquire Live Status on WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Track Help</span>
                      </button>

                      <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expanded Detailed View */}
                {isExpanded && (
                  <div className="p-4 sm:p-6 border-t border-slate-200 space-y-5 bg-white animate-fadeIn">
                    {/* 4-STAGE INTERACTIVE TRACKING TIMELINE */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-700/80 pb-3">
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-emerald-400" />
                          <h5 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                            Live Order Tracking Status (நேரலை கண்காணிப்பு)
                          </h5>
                        </div>
                        <div className="text-xs text-slate-300 font-mono flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          <span>Estimated Arrival: <strong className="text-white">{order.estimatedDeliveryTime || 'Within 2 Hours'}</strong></span>
                        </div>
                      </div>

                      {/* 4 Steps Stepper (Pending -> Processing -> Out for Delivery -> Delivered) */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 relative pt-2">
                        {[
                          {
                            stage: 1,
                            code: 'pending',
                            name: 'Pending',
                            tamil: 'ஆர்டர் பெறப்பட்டது',
                            desc: 'Order confirmed & sent to store fulfillment',
                            icon: '📝'
                          },
                          {
                            stage: 2,
                            code: 'processing',
                            name: 'Processing',
                            tamil: 'தயாராகிறது / பேக்கிங்',
                            desc: 'Fresh items picked, weighed & packaged',
                            icon: '📦'
                          },
                          {
                            stage: 3,
                            code: 'out_for_delivery',
                            name: 'Out for Delivery',
                            tamil: 'டெலிவரிக்கு புறப்பட்டது',
                            desc: 'Rider dispatched to your address',
                            icon: '🚚'
                          },
                          {
                            stage: 4,
                            code: 'delivered',
                            name: 'Delivered',
                            tamil: 'டெலிவரி செய்யப்பட்டது',
                            desc: 'Safely handed over to you',
                            icon: '✅'
                          }
                        ].map((step) => {
                          const isCompleted = stageLevel >= step.stage;
                          const isCurrent = stageLevel === step.stage && order.orderStatus !== 'cancelled';

                          return (
                            <div
                              key={step.stage}
                              className={`p-3 rounded-2xl border transition-all text-left relative overflow-hidden ${
                                isCurrent
                                  ? 'bg-emerald-500/20 border-emerald-400 ring-2 ring-emerald-400/40'
                                  : isCompleted
                                  ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                                  : 'bg-slate-900/50 border-slate-800 text-slate-500 opacity-60'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 mb-1.5">
                                <span className="text-lg">{step.icon}</span>
                                {isCompleted && (
                                  <CheckCircle2
                                    className={`w-4 h-4 ${
                                      isCurrent ? 'text-emerald-300 animate-pulse' : 'text-emerald-400'
                                    }`}
                                  />
                                )}
                              </div>

                              <div className="text-xs font-black text-white leading-tight">
                                {step.name}
                              </div>
                              <div className="text-[10px] text-emerald-300 font-bold mt-0.5">
                                {step.tamil}
                              </div>
                              <div className="text-[9px] text-slate-400 leading-tight mt-1 hidden sm:block">
                                {step.desc}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Delivery Partner & Support Strip */}
                      <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-300 border-t border-slate-700/80">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                          <span>Delivered by: <strong>SS Super Market Fast Express Team</strong></span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span>Helpline:</span>
                          <a
                            href="tel:7299399199"
                            className="text-white hover:text-emerald-300 font-mono font-bold underline"
                          >
                            +91 72993 99199
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Order Items & Breakdown */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Left: Itemized Bill List */}
                      <div className="space-y-2">
                        <h6 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center justify-between">
                          <span>Items Ordered ({order.items.length})</span>
                          <span className="text-slate-500 font-mono">{order.itemCount} Units</span>
                        </h6>

                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-slate-50/50">
                          {order.items.map((it, idx) => (
                            <div key={idx} className="p-3 flex items-center justify-between gap-3 text-xs">
                              <div className="flex items-center gap-2.5 truncate">
                                <span className="text-lg shrink-0">{it.iconEmoji}</span>
                                <div className="truncate">
                                  <p className="font-bold text-slate-900 truncate">{it.productName}</p>
                                  <p className="text-[11px] text-slate-500">
                                    {it.variantLabel} × <strong className="text-slate-800">{it.quantity}</strong>
                                  </p>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="font-mono font-black text-slate-900">₹{it.total}</span>
                                {it.mrp > it.price && (
                                  <span className="block text-[10px] text-slate-400 line-through">
                                    ₹{it.mrp * it.quantity}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Right: Address & Price Breakdown */}
                      <div className="space-y-4">
                        {/* Address Box */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                          <div className="flex items-center gap-1.5 text-slate-500 font-bold text-[10px] uppercase tracking-wider">
                            <MapPin className="w-3.5 h-3.5 text-fuchsia-600" />
                            <span>Delivery Destination</span>
                          </div>
                          <p className="font-black text-slate-900 text-sm">
                            {order.customerName} (+91 {order.customerPhone})
                          </p>
                          <p className="text-slate-700 leading-snug">
                            {order.address.doorAndStreet}, {order.address.areaLandmark}
                          </p>
                          <p className="text-slate-600">
                            {order.address.city} - {order.address.pincode}
                          </p>
                        </div>

                        {/* Price Breakdown */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                          <div className="flex justify-between text-slate-600">
                            <span>Subtotal (MRP Total):</span>
                            <span className="font-mono">₹{order.mrpTotal || order.subtotal}</span>
                          </div>

                          {order.savingsTotal > 0 && (
                            <div className="flex justify-between text-emerald-700 font-semibold">
                              <span>Store Savings:</span>
                              <span className="font-mono">-₹{order.savingsTotal}</span>
                            </div>
                          )}

                          {order.couponDiscount > 0 && (
                            <div className="flex justify-between text-pink-700 font-semibold">
                              <span>Coupon ({order.couponCode}):</span>
                              <span className="font-mono">-₹{order.couponDiscount}</span>
                            </div>
                          )}

                          {order.pointsDiscount > 0 && (
                            <div className="flex justify-between text-amber-700 font-semibold">
                              <span>SS Coins Redeemed:</span>
                              <span className="font-mono">-₹{order.pointsDiscount}</span>
                            </div>
                          )}

                          <div className="flex justify-between text-slate-600">
                            <span>Home Delivery:</span>
                            <span className="font-mono font-bold">
                              {order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm font-black text-slate-900">
                            <span>Total Payable:</span>
                            <span className="text-base font-mono text-emerald-700">₹{order.totalAmount}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Scratch Card CTA Alert if eligible */}
                    {order.scratchEligibleBillNo && onStartScratchAndWin && (
                      <div className="p-4 rounded-2xl bg-gradient-to-r from-pink-500/10 via-fuchsia-500/10 to-rose-500/10 border-2 border-pink-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-pink-500 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                            🎟️
                          </div>
                          <div>
                            <h6 className="text-xs sm:text-sm font-black text-slate-900">
                              Special Scratch Card Eligible!
                            </h6>
                            <p className="text-[11px] text-slate-600">
                              Eligible Bill Number: <strong className="text-[#E6007E] font-mono">{order.scratchEligibleBillNo}</strong>
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onStartScratchAndWin(order.scratchEligibleBillNo, order.totalAmount)}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white font-black text-xs shadow-md shadow-pink-500/20 transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                          <span>Scratch Card Now (பரிசை வெல்லுங்கள்)</span>
                        </button>
                      </div>
                    )}

                    {/* Footer Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => handleAskWhatsAppTracking(order, e)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Track via WhatsApp (72993 99199)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openWhatsAppForOrder(order)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share Order</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={onOpenShopping}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Re-Order Similar Items</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
