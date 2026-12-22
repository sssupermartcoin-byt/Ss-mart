import React, { useState } from 'react';
import { ShopOrder } from '../../types';
import { openWhatsAppForOrder } from '../../utils/shopEngine';
import {
  X,
  Package,
  Clock,
  MapPin,
  CheckCircle,
  Truck,
  RotateCcw,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Share2
} from 'lucide-react';

interface OrdersHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: ShopOrder[];
  onReorder?: (order: ShopOrder) => void;
  onStartScratch?: (billNo: string, amount: number) => void;
}

export const OrdersHistoryModal: React.FC<OrdersHistoryModalProps> = ({
  isOpen,
  onClose,
  orders,
  onReorder,
  onStartScratch,
}) => {
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(
    orders[0]?.id || null
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden text-left my-auto flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-pink-100 text-[#E6007E] flex items-center justify-center font-bold">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                My Orders & Live Tracking (எனது ஆர்டர்கள்)
              </h3>
              <p className="text-[11px] font-semibold text-slate-500">
                Total Orders: <strong className="text-slate-800">{orders.length}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Orders List */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {orders.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto text-3xl">
                📦
              </div>
              <h4 className="text-sm font-black text-slate-700">No orders placed yet</h4>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Orders you place through SS Super Market Online will appear here with live tracking.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const isExpanded = expandedOrderId === order.id;

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs hover:border-fuchsia-200 transition-colors text-xs"
                >
                  {/* Order Card Summary Header */}
                  <div
                    onClick={() =>
                      setExpandedOrderId(isExpanded ? null : order.id)
                    }
                    className="p-4 bg-slate-50/70 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-100/70 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-slate-900 text-sm">
                          {order.id}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 capitalize">
                          {order.orderStatus.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {new Date(order.createdAt).toLocaleDateString()} at{' '}
                        {new Date(order.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        • {order.itemCount} items
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-sm font-black text-[#E6007E] font-mono">
                          ₹{order.totalAmount}
                        </span>
                        <span className="block text-[10px] text-slate-400 capitalize">
                          {order.paymentMethod.replace(/_/g, ' ')}
                        </span>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Expanded Order Details */}
                  {isExpanded && (
                    <div className="p-4 border-t border-slate-100 space-y-3 bg-white animate-fadeIn">
                      {/* Live Tracking Timeline */}
                      <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-50/70 to-teal-50/70 border border-emerald-100">
                        <h5 className="font-black text-emerald-950 text-[11px] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Delivery Status & ETA: {order.estimatedDeliveryTime}</span>
                        </h5>

                        <div className="grid grid-cols-4 gap-1 text-center">
                          {[
                            { label: 'Confirmed', done: true },
                            { label: 'Packed', done: true },
                            { label: 'On Way', done: order.orderStatus === 'out_for_delivery' || order.orderStatus === 'delivered' },
                            { label: 'Delivered', done: order.orderStatus === 'delivered' },
                          ].map((step, idx) => (
                            <div key={idx} className="flex flex-col items-center">
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                  step.done
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-slate-200 text-slate-400'
                                }`}
                              >
                                {step.done ? '✓' : idx + 1}
                              </div>
                              <span
                                className={`text-[9px] mt-1 font-bold ${
                                  step.done ? 'text-emerald-900' : 'text-slate-400'
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Items List */}
                      <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                        {order.items.map((it, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-base">{it.iconEmoji}</span>
                              <div>
                                <p className="font-bold text-slate-800">{it.productName}</p>
                                <p className="text-[10px] text-slate-400">
                                  {it.variantLabel} × {it.quantity}
                                </p>
                              </div>
                            </div>
                            <span className="font-mono font-bold text-slate-800">
                              ₹{it.total}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Address & Slot */}
                      <div className="p-3 bg-slate-50 rounded-xl text-slate-600 space-y-0.5">
                        <p className="font-bold text-slate-800">
                          {order.customerName} ({order.customerPhone})
                        </p>
                        <p>
                          {order.address.doorAndStreet}, {order.address.areaLandmark},{' '}
                          {order.address.city} - {order.address.pincode}
                        </p>
                        <p className="text-[10px] text-slate-400 pt-1">
                          Slot: <strong className="text-slate-700">{order.deliverySlot}</strong>
                        </p>
                      </div>

                      {/* Scratch Card CTA if eligible */}
                      {order.scratchEligibleBillNo && onStartScratch && (
                        <div className="p-3 rounded-xl bg-pink-50 border border-pink-200 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-black text-[#E6007E]">
                              🎉 Scratch & Win Eligible!
                            </p>
                            <p className="text-[10px] text-slate-600">
                              Bill: {order.scratchEligibleBillNo}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onStartScratch(order.scratchEligibleBillNo!, order.totalAmount);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#E6007E] text-white font-bold text-xs cursor-pointer hover:bg-[#c8006e]"
                          >
                            Scratch Now
                          </button>
                        </div>
                      )}

                      {/* Action buttons */}
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openWhatsAppForOrder(order)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold border border-emerald-200 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>WhatsApp Status</span>
                        </button>

                        {onReorder && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onReorder(order);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Re-Order Items</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
