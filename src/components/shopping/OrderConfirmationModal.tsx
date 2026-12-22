import React from 'react';
import { ShopOrder } from '../../types';
import { openWhatsAppForOrder } from '../../utils/shopEngine';
import {
  CheckCircle,
  Share2,
  Printer,
  Sparkles,
  ShoppingBag,
  Clock,
  MapPin,
  ExternalLink,
  Ticket
} from 'lucide-react';

interface OrderConfirmationModalProps {
  order: ShopOrder | null;
  onClose: () => void;
  onStartScratch?: (billNo: string, amount: number) => void;
  onViewAllOrders?: () => void;
}

export const OrderConfirmationModal: React.FC<OrderConfirmationModalProps> = ({
  order,
  onClose,
  onStartScratch,
  onViewAllOrders,
}) => {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-left my-auto flex flex-col max-h-[92vh]">
        {/* Top Celebration Banner */}
        <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white p-6 text-center relative overflow-hidden shrink-0">
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center mx-auto mb-3 shadow-inner">
            <CheckCircle className="w-10 h-10 text-white" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-950/40 px-3 py-1 rounded-full inline-block mb-1">
            Order Confirmed (ஆர்டர் உறுதி செய்யப்பட்டது)
          </span>
          <h2 className="text-xl sm:text-2xl font-black">Thank You For Your Order!</h2>
          <p className="text-xs text-emerald-100 mt-1">
            Order ID: <span className="font-mono font-black text-white">{order.id}</span>
          </p>

          <div className="mt-3 inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-xs px-3 py-1.5 rounded-xl text-xs font-bold text-white">
            <Clock className="w-4 h-4 text-emerald-200" />
            <span>Estimated Delivery: {order.estimatedDeliveryTime}</span>
          </div>
        </div>

        {/* Scrollable Receipt Area */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 text-xs">
          {/* Scratch Card Bonus Alert */}
          {order.scratchEligibleBillNo && onStartScratch && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-pink-50 border-2 border-pink-300 text-slate-900 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-pink-100 text-[#E6007E] flex items-center justify-center text-xl shrink-0">
                  <Ticket className="w-6 h-6 text-[#E6007E]" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-[#E6007E] flex items-center gap-1">
                    <span>🎉 Free Scratch Card Unlocked!</span>
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Bill No: <strong className="font-mono text-slate-900">{order.scratchEligibleBillNo}</strong> (₹{order.totalAmount})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartScratch(order.scratchEligibleBillNo!, order.totalAmount);
                }}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-[#E6007E] to-rose-600 hover:from-[#c8006e] hover:to-rose-700 text-white font-black text-xs shadow-xs cursor-pointer flex items-center justify-center gap-1.5 shrink-0 active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Scratch & Win Now!</span>
              </button>
            </div>
          )}

          {/* Delivery Details */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <h4 className="font-black text-slate-900 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>Delivering To</span>
            </h4>
            <p className="font-bold text-slate-800">
              {order.customerName} ({order.customerPhone})
            </p>
            <p className="text-slate-600">
              {order.address.doorAndStreet}, {order.address.areaLandmark},{' '}
              {order.address.city} - {order.address.pincode}
            </p>
            <p className="text-slate-500 text-[10px] pt-1 border-t border-slate-200">
              Slot: <strong className="text-slate-700">{order.deliverySlot}</strong>
            </p>
          </div>

          {/* Order Items Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-100/70 px-3 py-2 font-black text-slate-700 uppercase tracking-wider text-[10px]">
              Ordered Items ({order.items.length})
            </div>
            <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
              {order.items.map((it, idx) => (
                <div key={idx} className="p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base">{it.iconEmoji}</span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{it.productName}</p>
                      <p className="text-[10px] text-slate-400">
                        {it.variantLabel} × {it.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-slate-900 shrink-0">
                    ₹{it.total}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Bill Breakup */}
          <div className="space-y-1.5 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80 text-slate-600">
            <div className="flex justify-between">
              <span>Items Total (MRP)</span>
              <span className="font-mono text-slate-800">₹{order.mrpTotal}</span>
            </div>
            {order.savingsTotal > 0 && (
              <div className="flex justify-between text-emerald-600 font-bold">
                <span>Total Savings & Discounts</span>
                <span className="font-mono">-₹{order.savingsTotal}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span className="font-mono text-emerald-600 font-bold">
                {order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-black text-slate-900">
              <span>Grand Total</span>
              <span className="font-mono text-[#E6007E]">₹{order.totalAmount}</span>
            </div>
            <div className="text-[10px] text-slate-400 font-medium">
              Payment Method:{' '}
              <strong className="text-slate-700 capitalize">
                {order.paymentMethod === 'cod'
                  ? 'Cash on Delivery (COD)'
                  : order.paymentMethod === 'upi_qr'
                  ? 'UPI Payment'
                  : 'Store Wallet'}
              </strong>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => openWhatsAppForOrder(order)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Send to Store WhatsApp</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {onViewAllOrders && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewAllOrders();
                }}
                className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                My Orders
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
