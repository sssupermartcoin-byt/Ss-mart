import React, { useState } from 'react';
import { CartItem, StoreCoupon } from '../../types';
import { validateCoupon, getStoredCoupons, getStoreConfig } from '../../utils/shopEngine';
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Tag,
  Sparkles,
  ArrowRight,
  Truck,
  Coins,
  ShieldCheck
} from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (productId: string, variantId: string, quantity: number) => void;
  onClearCart: () => void;
  onProceedToCheckout: (cartSummary: {
    subtotal: number;
    mrpTotal: number;
    savingsTotal: number;
    couponCode?: string;
    couponDiscount: number;
    pointsRedeemed?: number;
    pointsDiscount: number;
    deliveryFee: number;
    totalAmount: number;
  }) => void;
  customerPoints?: number;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onClearCart,
  onProceedToCheckout,
  customerPoints = 0,
}) => {
  const storeConfig = getStoreConfig();
  const storedCoupons = getStoredCoupons().filter((c) => c.isActive !== false);
  const FREE_DELIVERY_THRESHOLD = storeConfig.freeDeliveryThreshold ?? 499;
  const STANDARD_DELIVERY_FEE = storeConfig.standardDeliveryFee ?? 30;

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    message: string;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Points redemption toggle (10 points = ₹1 discount)
  const [usePoints, setUsePoints] = useState(false);
  const maxPointsDiscount = Math.min(Math.floor(customerPoints / 10), 100); // max ₹100 discount
  const pointsToRedeem = usePoints ? maxPointsDiscount * 10 : 0;
  const pointsDiscount = usePoints ? maxPointsDiscount : 0;

  if (!isOpen) return null;

  // Bulk pricing calculations
  const { subtotal, mrpTotal, bulkSavingsTotal, totalCartWalletPoints } = cartItems.reduce(
    (acc, item) => {
      const isBulk = Boolean(
        item.variant.bulkPrice && item.quantity >= (item.variant.bulkMinQty || 3)
      );
      const effectivePrice = isBulk ? item.variant.bulkPrice! : item.variant.price;
      const bulkSaving = isBulk ? (item.variant.price - item.variant.bulkPrice!) * item.quantity : 0;

      return {
        subtotal: acc.subtotal + effectivePrice * item.quantity,
        mrpTotal: acc.mrpTotal + item.variant.mrp * item.quantity,
        bulkSavingsTotal: acc.bulkSavingsTotal + bulkSaving,
        totalCartWalletPoints: acc.totalCartWalletPoints + (item.product.walletPoints || 0) * item.quantity,
      };
    },
    { subtotal: 0, mrpTotal: 0, bulkSavingsTotal: 0, totalCartWalletPoints: 0 }
  );

  const storeDiscount = mrpTotal - subtotal;

  const deliveryFee =
    subtotal >= FREE_DELIVERY_THRESHOLD || cartItems.length === 0
      ? 0
      : STANDARD_DELIVERY_FEE;

  const couponDiscount = appliedCoupon ? appliedCoupon.discount : 0;
  const totalSavings = storeDiscount + couponDiscount + pointsDiscount;
  const totalAmount = Math.max(0, subtotal - couponDiscount - pointsDiscount + deliveryFee);

  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const freeDeliveryProgress = Math.min(
    100,
    Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );

  const handleApplyCoupon = (codeToApply?: string) => {
    const code = (codeToApply || couponInput).trim();
    if (!code) return;
    setCouponError(null);
    const res = validateCoupon(code, subtotal);
    if (res.valid) {
      setAppliedCoupon({ code: code.toUpperCase(), discount: res.discount, message: res.message });
      setCouponInput('');
    } else {
      setCouponError(res.message);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
  };

  const handleProceed = () => {
    if (cartItems.length === 0) return;
    onProceedToCheckout({
      subtotal,
      mrpTotal,
      savingsTotal: totalSavings,
      couponCode: appliedCoupon?.code,
      couponDiscount,
      pointsRedeemed: pointsToRedeem,
      pointsDiscount,
      deliveryFee,
      totalAmount,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col justify-between text-left overflow-hidden">
        {/* Cart Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-fuchsia-100 text-[#E6007E] flex items-center justify-center font-bold">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-1.5">
                <span>Your Grocery Cart</span>
                <span className="text-xs bg-[#E6007E] text-white px-2 py-0.5 rounded-full font-mono">
                  {cartItems.reduce((acc, i) => acc + i.quantity, 0)}
                </span>
              </h3>
              <p className="text-[11px] font-semibold text-slate-500">
                SS Super Market • Express Delivery
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-[11px] font-bold text-rose-600 hover:text-rose-700 px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Free Delivery Meter */}
        <div className="bg-emerald-50/70 px-4 py-2.5 border-b border-emerald-100 flex flex-col gap-1.5 text-xs">
          <div className="flex items-center justify-between font-bold text-emerald-800">
            <span className="flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-emerald-600" />
              {remainingForFreeDelivery === 0 ? (
                <span>🎉 Yay! You unlocked FREE Delivery! (இலவச டெலிவரி)</span>
              ) : (
                <span>Add ₹{remainingForFreeDelivery} more for FREE Delivery!</span>
              )}
            </span>
            <span className="font-mono">{freeDeliveryProgress}%</span>
          </div>
          <div className="w-full h-1.5 bg-emerald-200/60 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-300"
              style={{ width: `${freeDeliveryProgress}%` }}
            />
          </div>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cartItems.length === 0 ? (
            <div className="text-center py-16 px-4 space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-pink-50 text-[#E6007E] flex items-center justify-center mx-auto text-3xl">
                🛒
              </div>
              <h4 className="text-base font-black text-slate-800">Your cart is empty</h4>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Explore our fresh vegetables, grocery staples, and special super saver offers.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-[#E6007E] text-white font-bold text-xs shadow-xs hover:bg-[#c8006e] transition-colors cursor-pointer"
              >
                Browse Products (பொருட்களை பார்க்க)
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cartItems.map((item) => {
                const isBulk = Boolean(
                  item.variant.bulkPrice && item.quantity >= (item.variant.bulkMinQty || 3)
                );
                const effectivePrice = isBulk ? item.variant.bulkPrice! : item.variant.price;
                const minBulkQty = item.variant.bulkMinQty || 3;

                return (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between gap-3 text-left"
                  >
                    <div className="w-12 h-12 rounded-xl bg-white border border-slate-100 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
                      <img
                        src={item.product.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80'}
                        alt={item.product.name}
                        className="w-full h-full object-cover rounded-xl"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
                        }}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-black text-slate-900 truncate leading-tight">
                        {item.product.name}
                      </h4>
                      <div className="text-[11px] font-bold text-[#E6007E] truncate">
                        {item.variant.label}
                      </div>

                      {/* Single vs Bulk Pricing */}
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-xs font-black text-slate-900 font-mono">
                          ₹{effectivePrice}
                        </span>
                        {item.variant.mrp > effectivePrice && (
                          <span className="text-[10px] text-slate-400 line-through font-mono">
                            ₹{item.variant.mrp}
                          </span>
                        )}
                        {isBulk && (
                          <span className="text-[9px] font-black uppercase text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded-sm">
                            Wholesale Rate
                          </span>
                        )}
                      </div>

                      {/* Bulk Wholesale Hint or Active Badge */}
                      {item.variant.bulkPrice && !isBulk && item.quantity < minBulkQty && (
                        <p className="text-[9px] font-bold text-amber-700 mt-0.5">
                          Buy {minBulkQty - item.quantity} more @ ₹{item.variant.bulkPrice}/pc wholesale!
                        </p>
                      )}
                      {item.product.walletPoints && (
                        <p className="text-[9px] font-medium text-purple-700">
                          🪙 +{item.product.walletPoints * item.quantity} SS Coins
                        </p>
                      )}
                    </div>

                    {/* Quantity Stepper */}
                    <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-1.5 py-1 shrink-0 shadow-2xs">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQuantity(
                            item.productId,
                            item.variantId,
                            item.quantity - 1
                          )
                        }
                        className="w-5 h-5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        {item.quantity === 1 ? (
                          <Trash2 className="w-3 h-3 text-rose-500" />
                        ) : (
                          <Minus className="w-3 h-3" />
                        )}
                      </button>
                      <span className="text-xs font-black font-mono px-1 min-w-4 text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQuantity(
                            item.productId,
                            item.variantId,
                            item.quantity + 1
                          )
                        }
                        className="w-5 h-5 rounded-lg bg-[#E6007E] text-white hover:bg-[#c8006e] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Coupon Code Section */}
          {cartItems.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#E6007E]" />
                  <span>Apply Store Coupon (கூப்பன் குறியீடு)</span>
                </span>
                {appliedCoupon && (
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>

              {appliedCoupon ? (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs flex items-center justify-between text-emerald-800">
                  <div className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Coupon {appliedCoupon.code} Applied!</span>
                  </div>
                  <span className="font-mono font-black text-emerald-700">
                    -₹{appliedCoupon.discount}
                  </span>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="e.g. SSSUPER50"
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono uppercase font-bold focus:outline-hidden focus:border-[#E6007E]"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyCoupon()}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition-colors cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {couponError && (
                    <p className="text-[11px] font-bold text-rose-600 mt-1">
                      {couponError}
                    </p>
                  )}

                  {/* Available coupon chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pt-2 no-scrollbar">
                    {storedCoupons.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="text-[10px] font-bold px-2 py-1 rounded-lg bg-pink-50 border border-pink-200 text-[#E6007E] hover:bg-pink-100 transition-colors whitespace-nowrap cursor-pointer shrink-0"
                      >
                        {c.code} ({c.discount ? `₹${c.discount}` : `${c.percent}%`} OFF)
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Loyalty Points Redemption Option */}
              {customerPoints >= 50 && (
                <div className="mt-2 p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="redeemPointsCheckbox"
                      checked={usePoints}
                      onChange={(e) => setUsePoints(e.target.checked)}
                      className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                    />
                    <label
                      htmlFor="redeemPointsCheckbox"
                      className="font-bold text-slate-800 cursor-pointer"
                    >
                      Use SS Coins ({customerPoints} SS Coins Available)
                      <span className="block text-[10px] font-medium text-slate-500">
                        Redeem {pointsToRedeem} SS Coins for ₹{pointsDiscount} cash discount
                      </span>
                    </label>
                  </div>
                  {usePoints && (
                    <span className="font-mono font-black text-amber-800">
                      -₹{pointsDiscount}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bill Summary & Proceed Footer */}
        {cartItems.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/60 space-y-3">
            <div className="space-y-1.5 text-xs text-slate-600 font-medium">
              <div className="flex items-center justify-between">
                <span>Items Total (MRP)</span>
                <span className="font-mono text-slate-800">₹{mrpTotal}</span>
              </div>

              {storeDiscount > 0 && (
                <div className="flex items-center justify-between text-emerald-600">
                  <span>Store Discount</span>
                  <span className="font-mono">-₹{storeDiscount}</span>
                </div>
              )}

              {bulkSavingsTotal > 0 && (
                <div className="flex items-center justify-between text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded">
                  <span>Wholesale Bulk Savings</span>
                  <span className="font-mono">-₹{bulkSavingsTotal}</span>
                </div>
              )}

              {couponDiscount > 0 && (
                <div className="flex items-center justify-between text-emerald-600">
                  <span>Coupon Discount ({appliedCoupon?.code})</span>
                  <span className="font-mono">-₹{couponDiscount}</span>
                </div>
              )}

              {pointsDiscount > 0 && (
                <div className="flex items-center justify-between text-amber-700 font-bold">
                  <span>SS Coin Discount</span>
                  <span className="font-mono">-₹{pointsDiscount}</span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span>Delivery Fee</span>
                <span className="font-mono font-bold">
                  {deliveryFee === 0 ? (
                    <span className="text-emerald-600">FREE</span>
                  ) : (
                    `₹${deliveryFee}`
                  )}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm sm:text-base font-black text-slate-900">
                <span>Total Amount Payable</span>
                <span className="font-mono text-[#E6007E]">₹{totalAmount}</span>
              </div>

              {totalSavings > 0 && (
                <div className="text-[11px] font-bold text-emerald-700 text-center py-1 bg-emerald-100/60 rounded-lg">
                  🎉 Total Savings on this order: ₹{totalSavings}
                </div>
              )}

              {totalCartWalletPoints > 0 && (
                <div className="text-[11px] font-bold text-purple-800 text-center py-1 bg-purple-50 border border-purple-200 rounded-lg flex items-center justify-center gap-1.5">
                  <span>🪙 இந்த ஆர்டரில் உங்களுக்கு +{totalCartWalletPoints} SS வாலட் பாயிண்ட்ஸ் கிடைக்கும்!</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleProceed}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#E6007E] via-rose-600 to-pink-600 hover:from-[#c8006e] hover:to-rose-700 text-white font-black text-sm shadow-md shadow-pink-500/20 transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95"
            >
              <span>Proceed to Delivery & Payment (₹{totalAmount})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
