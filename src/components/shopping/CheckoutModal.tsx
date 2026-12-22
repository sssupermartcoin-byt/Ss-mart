import React, { useState } from 'react';
import {
  CartItem,
  ShopDeliveryAddress,
  ShopPaymentMethod,
  ShopOrder
} from '../../types';
import { DELIVERY_SLOTS } from '../../data/groceryProducts';
import { saveNewOrder } from '../../utils/shopEngine';
import { PaymentGatewayModal } from '../payment/PaymentGatewayModal';
import { PaymentConfirmationResult } from '../../utils/paymentGateway';
import {
  X,
  MapPin,
  Clock,
  CreditCard,
  Truck,
  CheckCircle2,
  Phone,
  User,
  Building,
  QrCode,
  Banknote,
  Sparkles,
  ArrowRight,
  Smartphone
} from 'lucide-react';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  cartSummary: {
    subtotal: number;
    mrpTotal: number;
    savingsTotal: number;
    couponCode?: string;
    couponDiscount: number;
    pointsRedeemed?: number;
    pointsDiscount: number;
    deliveryFee: number;
    totalAmount: number;
  };
  customerPhone?: string;
  customerName?: string;
  customerAddress?: string;
  customerArea?: string;
  customerPincode?: string;
  onOrderSuccess: (order: ShopOrder) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  cartSummary,
  customerPhone = '',
  customerName = '',
  customerAddress = '',
  customerArea = '',
  customerPincode = '',
  onOrderSuccess,
}) => {
  // Address Form State
  const [fullName, setFullName] = useState(customerName || 'Customer');
  const [phone, setPhone] = useState(customerPhone || '');
  const [doorAndStreet, setDoorAndStreet] = useState(customerAddress || '');
  const [areaLandmark, setAreaLandmark] = useState(customerArea || '');
  const [city, setCity] = useState('Chennai');
  const [pincode, setPincode] = useState(customerPincode || '600001');
  const [addressType, setAddressType] = useState<'home' | 'work' | 'other'>('home');

  // Delivery Slot
  const [selectedSlot, setSelectedSlot] = useState(DELIVERY_SLOTS[0].title);

  // Payment Method
  const [paymentMethod, setPaymentMethod] = useState<ShopPaymentMethod>('gpay');
  const [isPaymentGatewayOpen, setIsPaymentGatewayOpen] = useState(false);

  // Order Notes
  const [notes, setNotes] = useState('');

  // Validation / Submitting
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const validateAddress = () => {
    if (!fullName.trim()) {
      setError('Please enter your full name (பெயர் உள்ளிடவும்)');
      return false;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 10) {
      setError('Please provide a valid 10-digit mobile number (மொபைல் எண்)');
      return false;
    }
    if (!doorAndStreet.trim()) {
      setError('Please provide Door / House number & Street (முகவரி)');
      return false;
    }
    if (!pincode.trim() || pincode.length < 6) {
      setError('Please enter a valid 6-digit Pincode (பின்கோடு)');
      return false;
    }
    setError(null);
    return true;
  };

  const finalizeOrder = (paidTxnId?: string, overrideMethod?: ShopPaymentMethod) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    setIsSubmitting(true);

    try {
      const address: ShopDeliveryAddress = {
        fullName: fullName.trim(),
        phone: cleanPhone,
        doorAndStreet: doorAndStreet.trim(),
        areaLandmark: areaLandmark.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        addressType,
      };

      const finalMethod = overrideMethod || paymentMethod;

      const newOrder = saveNewOrder({
        customerPhone: cleanPhone,
        customerName: fullName.trim(),
        items: cartItems,
        subtotal: cartSummary.subtotal,
        mrpTotal: cartSummary.mrpTotal,
        savingsTotal: cartSummary.savingsTotal,
        couponCode: cartSummary.couponCode,
        couponDiscount: cartSummary.couponDiscount,
        pointsRedeemed: cartSummary.pointsRedeemed,
        pointsDiscount: cartSummary.pointsDiscount,
        deliveryFee: cartSummary.deliveryFee,
        totalAmount: cartSummary.totalAmount,
        address,
        deliverySlot: selectedSlot,
        paymentMethod: finalMethod,
        notes: notes.trim() + (paidTxnId ? ` [Verified Txn: ${paidTxnId}]` : ''),
      });

      onOrderSuccess(newOrder);
    } catch (e) {
      setError('Failed to place order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePlaceOrder = () => {
    if (!validateAddress()) return;

    // If customer selected Google Pay or UPI QR, launch secured payment gateway
    if (paymentMethod === 'gpay' || paymentMethod === 'upi_qr') {
      setIsPaymentGatewayOpen(true);
      return;
    }

    // COD or Wallet
    finalizeOrder();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden text-left my-auto flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Delivery & Checkout (டெலிவரி & பணம் செலுத்துதல்)
              </h3>
              <p className="text-[11px] font-semibold text-slate-500">
                Order Total: <strong className="text-slate-900 font-mono">₹{cartSummary.totalAmount}</strong> ({cartItems.length} items)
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

        {/* Form Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold animate-fadeIn">
              ⚠️ {error}
            </div>
          )}

          {/* Section 1: Delivery Address */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#E6007E]" />
              <span>1. Delivery Address (டெலிவரி முகவரி)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 font-medium focus:outline-hidden focus:border-[#E6007E]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">WhatsApp Mobile</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 font-mono font-bold focus:outline-hidden focus:border-[#E6007E]"
                  />
                </div>
              </div>
            </div>

            <div className="text-xs">
              <label className="font-bold text-slate-700 block mb-1">
                House / Flat No, Building & Street (கதவு எண் & தெரு)
              </label>
              <input
                type="text"
                value={doorAndStreet}
                onChange={(e) => setDoorAndStreet(e.target.value)}
                placeholder="e.g. No. 14, 2nd Main Road, Gandhi Nagar"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium focus:outline-hidden focus:border-[#E6007E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Area / Landmark</label>
                <input
                  type="text"
                  value={areaLandmark}
                  onChange={(e) => setAreaLandmark(e.target.value)}
                  placeholder="Near Pillayar Temple"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium focus:outline-hidden focus:border-[#E6007E]"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">City / Town</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Chennai"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium focus:outline-hidden focus:border-[#E6007E]"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Pincode</label>
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="600001"
                  maxLength={6}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold focus:outline-hidden focus:border-[#E6007E]"
                />
              </div>
            </div>

            {/* Address Type */}
            <div className="flex items-center gap-2 pt-1">
              {(['home', 'work', 'other'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setAddressType(type)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-xl border capitalize transition-colors cursor-pointer ${
                    addressType === type
                      ? 'bg-pink-50 border-[#E6007E] text-[#E6007E]'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {type === 'home' ? '🏠 Home' : type === 'work' ? '🏢 Work' : '📍 Other'}
                </button>
              ))}
            </div>
          </div>

          {/* Section 2: Delivery Slot */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100">
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>2. Delivery Slot (டெலிவரி நேரம்)</span>
            </h4>

            <div className="grid grid-cols-1 gap-2">
              {DELIVERY_SLOTS.map((slot) => {
                const isSelected = selectedSlot === slot.title;
                return (
                  <label
                    key={slot.id}
                    onClick={() => setSelectedSlot(slot.title)}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-fuchsia-50/70 border-[#E6007E] shadow-xs'
                        : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{slot.icon}</span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">{slot.title}</p>
                        <p className="text-[11px] text-slate-500">{slot.subtitle}</p>
                      </div>
                    </div>
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? 'border-[#E6007E] bg-[#E6007E] text-white'
                          : 'border-slate-300'
                      }`}
                    >
                      {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Section 3: Payment Method */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100">
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <span>3. Payment Option (பணம் செலுத்தும் முறை)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Google Pay (GPay) - Primary */}
              <button
                type="button"
                onClick={() => setPaymentMethod('gpay')}
                className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                  paymentMethod === 'gpay'
                    ? 'bg-blue-50/80 border-blue-600 text-blue-950 ring-2 ring-blue-500/20 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-black shadow-xs">
                      G
                    </div>
                    <span className="font-black text-xs text-blue-900">Google Pay (GPay)</span>
                  </div>
                  {paymentMethod === 'gpay' && (
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                </div>
                <div>
                  <div className="text-[11px] text-slate-600 font-medium">
                    1-Tap Instant UPI deep link / Secured merchant checkout
                  </div>
                  <span className="inline-block mt-1 text-[9px] font-bold bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded-sm">
                    Recommended
                  </span>
                </div>
              </button>

              {/* UPI QR Pay */}
              <button
                type="button"
                onClick={() => setPaymentMethod('upi_qr')}
                className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                  paymentMethod === 'upi_qr'
                    ? 'bg-indigo-50/80 border-indigo-600 text-indigo-950 ring-2 ring-indigo-500/20 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-indigo-600" />
                    <span className="font-black text-xs text-indigo-950">UPI QR Code</span>
                  </div>
                  {paymentMethod === 'upi_qr' && (
                    <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  )}
                </div>
                <div>
                  <div className="text-[11px] text-slate-600 font-medium">
                    Scan via PhonePe, Paytm, BHIM, or any UPI app
                  </div>
                  <span className="inline-block mt-1 text-[9px] font-bold bg-indigo-100 text-indigo-800 px-1.5 py-0.5 rounded-sm">
                    Any UPI App
                  </span>
                </div>
              </button>

              {/* Cash on Delivery */}
              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                  paymentMethod === 'cod'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-500/20 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Banknote className="w-5 h-5 text-emerald-600" />
                    <span className="font-black text-xs text-emerald-950">Cash on Delivery</span>
                  </div>
                  {paymentMethod === 'cod' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    Pay cash upon grocery delivery to doorstep
                  </div>
                </div>
              </button>

              {/* SS Super Market Wallet */}
              <button
                type="button"
                onClick={() => setPaymentMethod('wallet_points')}
                className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                  paymentMethod === 'wallet_points'
                    ? 'bg-amber-50 border-amber-500 text-amber-950 ring-2 ring-amber-500/20 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-600" />
                    <span className="font-black text-xs text-amber-950">Store Wallet Credit</span>
                  </div>
                  {paymentMethod === 'wallet_points' && (
                    <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    Redeem earned loyalty reward balance
                  </div>
                </div>
              </button>
            </div>

            {/* GPay payment prompt banner */}
            {paymentMethod === 'gpay' && (
              <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 text-xs flex items-center gap-3 animate-fadeIn">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-base shrink-0 shadow-xs">
                  G
                </div>
                <div>
                  <p className="font-bold text-blue-950">Direct Google Pay Gateway</p>
                  <p className="text-[11px] text-blue-800">
                    Clicking &quot;Confirm &amp; Pay&quot; will launch the secured Google Pay payment gateway. After payment is verified, your order is automatically confirmed!
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Delivery Instructions */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
            <label className="font-bold text-slate-700 block">
              Delivery Notes (Optional / ஏதேனும் குறிப்பு)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Ring bell, call before arrival, fresh vegetables only"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium focus:outline-hidden focus:border-[#E6007E]"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Payable Amount
            </span>
            <span className="text-xl font-black text-slate-900 font-mono">
              ₹{cartSummary.totalAmount}
            </span>
          </div>

          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={isSubmitting}
            className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#E6007E] via-rose-600 to-pink-600 hover:from-[#c8006e] hover:to-rose-700 text-white font-black text-sm shadow-md shadow-pink-500/20 transition-all cursor-pointer flex items-center gap-2 active:scale-95 disabled:opacity-50"
          >
            <span>{isSubmitting ? 'Placing Order...' : 'Confirm Order (ஆர்டர் செய்)'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
