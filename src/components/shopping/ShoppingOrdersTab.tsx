import React, { useState } from 'react';
import {
  Package,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  MapPin,
  RefreshCw,
  MessageCircle,
  Copy,
  ChevronDown,
  ChevronUp,
  AlertCircle
} from 'lucide-react';
import { ShopOrder, ShopOrderStatus } from '../../types';

interface ShoppingOrdersTabProps {
  orders: ShopOrder[];
  onReorder: (order: ShopOrder) => void;
  onCancelOrder: (orderId: string, reason: string) => void;
  onOpenStorefront: () => void;
}

export const ShoppingOrdersTab: React.FC<ShoppingOrdersTabProps> = ({
  orders,
  onReorder,
  onCancelOrder,
  onOpenStorefront
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'delivered' | 'cancelled'>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(orders[0]?.id || null);
  const [cancelModalOrderId, setCancelModalOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('address_change');
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  // Filter orders
  const filteredOrders = orders.filter((order) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'live') {
      return (
        order.orderStatus === 'submitted' ||
        order.orderStatus === 'processing' ||
        order.orderStatus === 'out_for_delivery'
      );
    }
    if (statusFilter === 'delivered') return order.orderStatus === 'delivered';
    if (statusFilter === 'cancelled') return order.orderStatus === 'cancelled';
    return true;
  });

  const handleCopyOrderId = (id: string) => {
    navigator.clipboard?.writeText(id);
    setCopiedOrderId(id);
    setTimeout(() => setCopiedOrderId(null), 2000);
  };

  const getStatusBadge = (status: ShopOrderStatus) => {
    switch (status) {
      case 'out_for_delivery':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 animate-pulse">
            <Truck className="w-3.5 h-3.5" />
            <span>Out for Delivery (வழியில் உள்ளது)</span>
          </span>
        );
      case 'delivered':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Delivered (டெலிவரி முடிந்தது)</span>
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800">
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancelled (ரத்து செய்யப்பட்டது)</span>
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-900">
            <Clock className="w-3.5 h-3.5" />
            <span>Packing in Store (தயாராகிறது)</span>
          </span>
        );
      case 'confirmed':
      case 'pending':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-indigo-100 text-indigo-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Order Confirmed (உறுதி செய்யப்பட்டது)</span>
          </span>
        );
    }
  };

  const renderTimeline = (status: ShopOrderStatus) => {
    if (status === 'cancelled') {
      return (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>இந்த ஆர்டர் ரத்து செய்யப்பட்டுள்ளது. பணம் ஏதேனும் செலுத்தப்பட்டிருந்தால் வாடிக்கையாளர் கணக்கில் திரும்ப வரவு வைக்கப்படும்.</span>
        </div>
      );
    }

    const steps = [
      { id: 'confirmed', label: 'Confirmed', tamil: 'உறுதியானது' },
      { id: 'processing', label: 'Packed', tamil: 'பேக்கிங்' },
      { id: 'out_for_delivery', label: 'On The Way', tamil: 'டெலிவரிக்கு' },
      { id: 'delivered', label: 'Delivered', tamil: 'வந்தது' }
    ];

    const stepIndexMap: Record<ShopOrderStatus, number> = {
      pending: 0,
      confirmed: 0,
      processing: 1,
      packed: 1,
      out_for_delivery: 2,
      delivered: 3,
      cancelled: -1
    };

    const currentIdx = stepIndexMap[status] ?? 0;

    return (
      <div className="py-2">
        <div className="flex items-center justify-between relative">
          {/* Background track line */}
          <div className="absolute top-3 left-3 right-3 h-1 bg-slate-200 z-0" />
          {/* Active track line */}
          <div
            className="absolute top-3 left-3 h-1 bg-[#E6007E] z-0 transition-all duration-500"
            style={{ width: `${(currentIdx / (steps.length - 1)) * 95}%` }}
          />

          {steps.map((s, idx) => {
            const isCompleted = idx <= currentIdx;
            const isCurrent = idx === currentIdx;

            return (
              <div key={s.id} className="flex flex-col items-center relative z-10">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black transition-all ${
                    isCompleted
                      ? 'bg-[#E6007E] text-white shadow-xs'
                      : 'bg-slate-200 text-slate-500'
                  } ${isCurrent ? 'ring-4 ring-pink-200 scale-110' : ''}`}
                >
                  {isCompleted ? '✓' : idx + 1}
                </div>
                <span className="text-[10px] font-bold text-slate-700 mt-1">
                  {s.label}
                </span>
                <span className="text-[9px] text-slate-400 font-medium">
                  {s.tamil}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col gap-5 text-left">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">📦</span>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Orders History • ஆர்டர்கள் விவரம்
            </h2>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {orders.length} orders
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            முதல் ஆர்டர் முதல் இன்றைய நாள் வரையிலான முழுமையான ஆர்டர் பட்டியல் (Up-to-date tracking)
          </p>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('live')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
              statusFilter === 'live'
                ? 'bg-blue-600 text-white'
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>On The Way</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('delivered')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
              statusFilter === 'delivered'
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Delivered</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('cancelled')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
              statusFilter === 'cancelled'
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancelled</span>
          </button>
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-12 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center text-3xl">
            📦
          </div>
          <h3 className="text-base font-black text-slate-800">
            No orders found in this category
          </h3>
          <p className="text-xs text-slate-500 max-w-sm">
            இந்த பிரிவில் எந்த ஆர்டர்களும் இல்லை. எங்கள் மளிகை பட்டியலில் இருந்து பொருட்களை உடனே ஆர்டர் செய்யுங்கள்!
          </p>
          <button
            type="button"
            onClick={onOpenStorefront}
            className="mt-2 px-5 py-2.5 rounded-xl bg-[#E6007E] text-white text-xs font-bold hover:bg-[#c8006e] transition-colors cursor-pointer shadow-xs"
          >
            Start Shopping Now (பொருட்கள் வாங்க)
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredOrders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            const isCancellable =
              order.orderStatus === 'submitted' || order.orderStatus === 'processing';

            return (
              <div
                key={order.id}
                id={`order-card-${order.id}`}
                className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow overflow-hidden"
              >
                {/* Order Top Bar */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleCopyOrderId(order.id)}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-mono font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
                      title="Copy Order ID"
                    >
                      <span>{order.id}</span>
                      <Copy className="w-3 h-3 text-slate-400" />
                    </button>
                    {copiedOrderId === order.id && (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                        Copied!
                      </span>
                    )}
                    <span className="text-xs text-slate-500 font-medium">
                      {new Date(order.createdAt).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 justify-between sm:justify-end">
                    {getStatusBadge(order.orderStatus)}

                    <button
                      type="button"
                      onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                      className="p-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                      title={isExpanded ? 'Collapse' : 'Expand details'}
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Tracking Timeline */}
                <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-slate-100">
                  {renderTimeline(order.orderStatus)}
                </div>

                {/* Order Summary Line */}
                <div className="p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left: Items peek */}
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2 overflow-hidden shrink-0">
                      {order.items.slice(0, 3).map((item, idx) => (
                        <div
                          key={idx}
                          className="w-10 h-10 rounded-xl bg-slate-100 border-2 border-white flex items-center justify-center text-lg shadow-xs"
                          title={item.productName}
                        >
                          {item.iconEmoji || '🛍️'}
                        </div>
                      ))}
                      {order.items.length > 3 && (
                        <div className="w-10 h-10 rounded-xl bg-slate-800 text-white border-2 border-white flex items-center justify-center text-xs font-black shadow-xs font-mono">
                          +{order.items.length - 3}
                        </div>
                      )}
                    </div>

                    <div>
                      <h4 className="text-xs sm:text-sm font-black text-slate-900 leading-tight">
                        {order.items.length} {order.items.length === 1 ? 'Item' : 'Items'} •{' '}
                        {order.items.map((i) => i.productName).join(', ').slice(0, 50)}...
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>
                          {order.address.area || order.address.street}, {order.address.city || 'Tamil Nadu'}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Right: Bill & Quick Action */}
                  <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                    <div className="text-left md:text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Total Amount
                      </span>
                      <span className="text-base sm:text-lg font-black text-slate-900 font-mono">
                        ₹{order.totalAmount}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Reorder button */}
                      <button
                        type="button"
                        onClick={() => onReorder(order)}
                        className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
                        <span>Reorder</span>
                      </button>

                      {/* WhatsApp Support button */}
                      <a
                        href={`https://wa.me/917299399199?text=${encodeURIComponent(
                          `வணக்கம் SS Super Market! எனது ஆர்டர் பற்றிய விவரம் அறிய விரும்புகிறேன்:\nOrder ID: ${order.id}\nமொத்த தொகை: ₹${order.totalAmount}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors cursor-pointer"
                        title="WhatsApp Order Support"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Expanded Details Section */}
                {isExpanded && (
                  <div className="px-4 sm:px-6 pb-5 pt-2 border-t border-slate-100 bg-slate-50/60 flex flex-col gap-4">
                    {/* Products List Table */}
                    <div>
                      <h5 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                        Ordered Items (பொருட்கள் பட்டியல்)
                      </h5>
                      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                        {order.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="p-3 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="text-xl">{item.iconEmoji || '🛍️'}</span>
                              <div>
                                <p className="font-bold text-slate-900">{item.productName}</p>
                                {item.tamilName && (
                                  <p className="text-[10px] text-slate-500">{item.tamilName}</p>
                                )}
                                <span className="text-[10px] text-slate-400 font-medium">
                                  Size: {item.variantLabel}
                                </span>
                              </div>
                            </div>

                            <div className="text-right font-mono">
                              <span className="text-slate-600">
                                {item.quantity} × ₹{item.price} ={' '}
                              </span>
                              <span className="font-black text-slate-900">₹{item.total}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Delivery & Payment Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {/* Delivery Address */}
                      <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">
                          Delivery Address (டெலிவரி முகவரி)
                        </span>
                        <p className="font-bold text-slate-800">{order.address.fullName}</p>
                        <p className="text-slate-600 mt-0.5">
                          {order.address.doorNo}, {order.address.street}
                        </p>
                        <p className="text-slate-600">
                          {order.address.area}, {order.address.city} - {order.address.pincode}
                        </p>
                        <p className="text-slate-500 mt-1 font-mono">📞 {order.address.phone}</p>
                        <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                          Slot: {order.deliverySlot}
                        </p>
                      </div>

                      {/* Payment & Bill Details */}
                      <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">
                            Payment & Bill Summary
                          </span>
                          <div className="space-y-1 font-mono text-slate-600 text-[11px]">
                            <div className="flex justify-between">
                              <span>Subtotal</span>
                              <span>₹{order.subtotal}</span>
                            </div>
                            {order.savingsTotal > 0 && (
                              <div className="flex justify-between text-emerald-600 font-bold">
                                <span>Discount Savings</span>
                                <span>-₹{order.savingsTotal}</span>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <span>Delivery Fee</span>
                              <span>{order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}</span>
                            </div>
                            <div className="flex justify-between pt-1 border-t border-slate-100 font-black text-slate-900 text-xs">
                              <span>Total Paid / Payable</span>
                              <span>₹{order.totalAmount}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">
                            Mode:{' '}
                            <strong className="text-slate-800 uppercase">
                              {order.paymentMethod === 'cash_on_delivery'
                                ? 'Cash On Delivery'
                                : 'UPI Online'}
                            </strong>
                          </span>
                          <span className="text-slate-500">
                            Status:{' '}
                            <strong className="text-emerald-700 uppercase">
                              {order.paymentStatus}
                            </strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Order Footer Actions */}
                    <div className="flex items-center justify-between pt-2">
                      {isCancellable ? (
                        <button
                          type="button"
                          onClick={() => setCancelModalOrderId(order.id)}
                          className="text-xs text-rose-600 hover:text-rose-800 font-bold underline cursor-pointer"
                        >
                          Cancel this order (ஆர்டரை ரத்து செய்)
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {order.orderStatus === 'delivered'
                            ? '✅ Order delivered successfully'
                            : order.orderStatus === 'cancelled'
                            ? '❌ This order was cancelled'
                            : '⚡ Live order in transit'}
                        </span>
                      )}

                      <a
                        href={`https://wa.me/917299399199?text=${encodeURIComponent(
                          `Order support requested for #${order.id}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Need help with this order?</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel Order Confirmation Modal */}
      {cancelModalOrderId && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 text-left animate-scaleUp">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center text-xl mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-slate-900">
              Cancel Order #{cancelModalOrderId}?
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              இந்த ஆர்டரை ரத்து செய்ய விரும்புகிறீர்களா? ரத்து செய்வதற்கான காரணத்தை தேர்ந்தெடுக்கவும்:
            </p>

            <div className="my-3 space-y-2">
              {[
                { id: 'address_change', label: 'Delivery address change (முகவரி மாற்றம்)' },
                { id: 'wrong_items', label: 'Ordered wrong products (தவறான பொருட்கள்)' },
                { id: 'delivery_delay', label: 'Need urgent delivery (அவசர டெலிவரி தேவை)' },
                { id: 'other', label: 'Other personal reason (வேறு காரணம்)' }
              ].map((r) => (
                <label
                  key={r.id}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                    cancelReason === r.id
                      ? 'border-[#E6007E] bg-pink-50/50 font-bold text-slate-900'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="cancel_reason"
                    checked={cancelReason === r.id}
                    onChange={() => setCancelReason(r.id)}
                    className="accent-[#E6007E]"
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center gap-2.5 mt-4">
              <button
                type="button"
                onClick={() => setCancelModalOrderId(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={() => {
                  onCancelOrder(cancelModalOrderId, cancelReason);
                  setCancelModalOrderId(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer shadow-xs"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
