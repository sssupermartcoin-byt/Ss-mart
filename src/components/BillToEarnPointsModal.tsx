import React, { useState, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { CustomerAccount, EarnedBillRecord } from '../types';
import {
  submitBillToEarnPoints,
  completeCustomerTask,
  getEarnedBills,
  getCurrentCustomer,
  isBillAlreadyRedeemed,
  validateMinimumBillNumber
} from '../utils/prizeEngine';
import { soundEffects } from '../utils/audioEffects';
import { compressImageFile } from '../utils/imageCompressor';
import {
  Receipt,
  Share2,
  Star,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  Clock,
  X,
  CreditCard,
  Banknote,
  Youtube,
  Instagram,
  Phone,
  Heart,
  Coins,
  ChevronRight,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Check,
  Ban,
  UploadCloud,
  Camera,
  Image as ImageIcon,
  Trash2,
  Eye,
  FileCheck
} from 'lucide-react';

interface BillToEarnPointsModalProps {
  customer: CustomerAccount;
  isOpen: boolean;
  onClose: () => void;
  onPointsUpdated: (updatedCustomer: CustomerAccount) => void;
  initialBillNumber?: string;
  initialBillAmount?: string;
}

export const BillToEarnPointsModal: React.FC<BillToEarnPointsModalProps> = ({
  customer,
  isOpen,
  onClose,
  onPointsUpdated,
  initialBillNumber,
  initialBillAmount
}) => {
  const [activeTab, setActiveTab] = useState<'bill' | 'social' | 'feedback' | 'buy'>('bill');

  // Form state for Option 1: Bill to Earn
  const [billDate, setBillDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [billNumber, setBillNumber] = useState<string>(() => initialBillNumber || '');
  const [totalAmount, setTotalAmount] = useState<string>(() => initialBillAmount || '');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash');
  const [billImage, setBillImage] = useState<string | null>(null);
  const [billImageName, setBillImageName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewModalImage, setPreviewModalImage] = useState<string | null>(null);
  const [billError, setBillError] = useState<string | null>(null);
  const [billSuccess, setBillSuccess] = useState<string | null>(null);
  const [isSubmittingBill, setIsSubmittingBill] = useState(false);

  // Social tasks loading state
  const [taskNotice, setTaskNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isProcessingTask, setIsProcessingTask] = useState(false);

  // Live real-time check across ALL options (Scratch Card, Points, Vouchers)
  const trimmedBill = billNumber.trim().toUpperCase();
  const alreadyUsedBill = useMemo(() => {
    if (!trimmedBill || trimmedBill.length < 3) return null;
    return isBillAlreadyRedeemed(trimmedBill);
  }, [trimmedBill]);

  // Image file handler with auto-compression
  const handleProcessImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setBillError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }

    setBillError(null);
    setBillImageName(file.name);

    compressImageFile(file, 1200, 0.8)
      .then((res) => {
        setBillImage(res.dataUrl);
      })
      .catch(() => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const result = event.target?.result as string;
          setBillImage(result);
        };
        reader.readAsDataURL(file);
      });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleProcessImageFile(e.dataTransfer.files[0]);
    }
  };

  // Update if initial props change or when modal opens
  React.useEffect(() => {
    if (initialBillNumber) setBillNumber(initialBillNumber);
    if (initialBillAmount) setTotalAmount(initialBillAmount);
  }, [initialBillNumber, initialBillAmount, isOpen]);

  if (!isOpen) return null;

  const currentPoints = customer?.points || 0;
  const completedTasks = customer?.completedTasks || {};

  // All bills submitted by this customer
  const customerEarnedBills = customer?.whatsappNumber
    ? getEarnedBills().filter((b) => b.customerPhone === customer.whatsappNumber)
    : [];

  // Calculated preview points for bill (100 Rs = 1 Point)
  const numAmount = parseFloat(totalAmount) || 0;
  const calculatedPoints = Math.floor(numAmount / 100);

  // Handle Bill Submission
  const handleSubmitBill = (e: React.FormEvent) => {
    e.preventDefault();
    setBillError(null);
    setBillSuccess(null);

    if (!billNumber.trim()) {
      setBillError('Please enter your bill number.');
      return;
    }

    const billValidation = validateMinimumBillNumber(billNumber);
    if (!billValidation.isValid) {
      setBillError(billValidation.message || 'Bill number must start at 67800 or above.');
      return;
    }

    if (alreadyUsedBill) {
      setBillError(`Bill #${alreadyUsedBill.billNumber} has already been used in ${alreadyUsedBill.prize.name}! One bill cannot be reused in any other option (1 Bill = 1 Time Use across ALL options).`);
      return;
    }

    if (!billDate) {
      setBillError('Please select the bill date.');
      return;
    }

    if (numAmount < 100) {
      setBillError('Minimum bill amount is ₹100 to claim SS Coins (100 Rs = 1 SS Coin).');
      return;
    }

    setIsSubmittingBill(true);

    try {
      const res = submitBillToEarnPoints({
        customerPhone: customer.whatsappNumber,
        billNumber: billNumber.trim(),
        billDate,
        billAmount: numAmount,
        paymentMethod,
        billImageUrl: billImage || undefined,
        billImageName: billImageName || undefined
      });

      if (res.success && res.pointsEarned) {
        const updated = getCurrentCustomer() || res.updatedAccount || {
          ...customer,
          points: currentPoints + res.pointsEarned
        };
        onPointsUpdated(updated);
        
        // Celebration sound and confetti
        soundEffects.playConfettiFanfare();
        confetti({
          particleCount: 75,
          spread: 80,
          origin: { y: 0.6 }
        });

        setBillSuccess(
          `Success! Added +${res.pointsEarned} SS Coins to your wallet for Bill #${billNumber.trim().toUpperCase()}! (1,000 SS Coins = ₹100 Cash). New Balance: ${(updated.points || 0)} SS Coins.`
        );
        setBillNumber('');
        setTotalAmount('');
        setBillImage(null);
        setBillImageName(null);
      } else {
        setBillError(res.error || 'Failed to submit bill');
      }
    } catch {
      setBillError('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmittingBill(false);
    }
  };

  // Handle Social or Feedback Task completion
  const handleCompleteTask = (taskKey: 'youtube' | 'instagram' | 'saveContact' | 'googleReview') => {
    setTaskNotice(null);
    setIsProcessingTask(true);

    try {
      const res = completeCustomerTask(customer.whatsappNumber, taskKey);
      if (res.success && res.pointsAwarded) {
        const updated = getCurrentCustomer() || res.updatedAccount || {
          ...customer,
          points: currentPoints + res.pointsAwarded,
          completedTasks: { ...completedTasks, [taskKey]: true }
        };
        onPointsUpdated(updated);
        setTaskNotice({
          type: 'success',
          text: `Task Verified! +${res.pointsAwarded} SS Coins credited directly to your wallet!`
        });
      } else {
        setTaskNotice({
          type: 'error',
          text: res.error || 'Failed to complete task'
        });
      }
    } catch {
      setTaskNotice({
        type: 'error',
        text: 'Unable to update task. Please try again.'
      });
    } finally {
      setIsProcessingTask(false);
    }
  };

  // Social media active tasks: tasks are removed once completed!
  const socialTasks = [
    {
      key: 'youtube' as const,
      title: 'YouTube Subscription',
      tamilTitle: 'யூடியூப் சப்ஸ்கிரைப்',
      points: 10,
      icon: <Youtube className="w-6 h-6 text-red-600" />,
      color: 'from-red-500 to-rose-600',
      description: 'Subscribe to SS Super Market official YouTube channel for grocery offers and updates.',
      actionUrl: 'https://youtube.com',
      actionLabel: 'Open YouTube Channel'
    },
    {
      key: 'instagram' as const,
      title: 'Instagram Follow',
      tamilTitle: 'இன்ஸ்டாகிராம் ஃபாலோ',
      points: 10,
      icon: <Instagram className="w-6 h-6 text-pink-600" />,
      color: 'from-pink-500 to-rose-500',
      description: 'Follow @sssupermarket on Instagram for daily vegetable prices and flash deals.',
      actionUrl: 'https://instagram.com',
      actionLabel: 'Open Instagram & Follow'
    },
    {
      key: 'saveContact' as const,
      title: 'Save Number 72993 99199',
      tamilTitle: 'எண் 7299399199 சேமிக்கவும்',
      points: 10,
      icon: <Phone className="w-6 h-6 text-emerald-600" />,
      color: 'from-emerald-500 to-teal-600',
      description: 'Save SS Super Market customer care WhatsApp 7299399199 in your contacts.',
      actionUrl: 'https://wa.me/917299399199?text=Hi%20SS%20Super%20Market',
      actionLabel: 'Message 72993 99199'
    }
  ];

  // Filter out completed tasks so they are removed
  const availableSocialTasks = socialTasks.filter((t) => !completedTasks[t.key]);
  const isGoogleReviewCompleted = !!completedTasks.googleReview;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] my-auto">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 text-white flex items-center justify-between gap-3 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 text-white flex items-center justify-center font-bold shadow-md shadow-blue-900/40 shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white">
                  Bill to Claim SS Coin
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/40 text-[10px] font-black uppercase text-blue-300">
                  Claim SS Coins
                </span>
              </div>
              <p className="text-xs text-slate-300">
                100 Rs = 1 SS Coin • 1,000 SS Coins = ₹100 Cash
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex flex-col items-end px-3 py-1 bg-white/10 rounded-xl text-right">
              <span className="text-[10px] uppercase text-slate-400 font-bold">SS Coin Balance</span>
              <span className="text-xs font-black text-amber-300 font-mono">
                {currentPoints} SS Coins (₹{((currentPoints / 1000) * 100).toFixed(2)})
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Only Bill to Claim Coin tab visible and open */}
        <div className="bg-slate-100/90 border-b border-slate-200 text-xs font-bold p-2 px-4 flex items-center justify-between shrink-0">
          <div className="inline-flex items-center gap-2 py-1.5 px-3 rounded-xl bg-white text-blue-700 shadow-xs border border-blue-200">
            <Receipt className="w-4 h-4 text-blue-600" />
            <span className="font-black">Bill to Claim SS Coin (பில் சமர்ப்பித்து SS Coin பெறுக)</span>
          </div>
          <span className="text-[11px] font-black text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
            100 Rs = 1 SS Coin
          </span>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {/* ======================================================== */}
          {/* OPTION 1: BILL TO CLAIM COIN (ONLY ACTIVE OPTION) */}
          {/* ======================================================== */}
          <div className="space-y-4">
            {/* Rules banner */}
            <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-xs text-blue-950 space-y-1">
                <p className="font-bold text-sm">Official Conversion &amp; Rules:</p>
                <p>
                  • <strong>100 Rs = 1 SS Coin</strong> (எ.கா: ₹500 பில் = 5 SS Coins)
                </p>
                <p>
                  • <strong>1,000 SS Coins = ₹100.00 Real Cash</strong> (வாலெட்டில் ரொக்கமாக மாற்றலாம்)
                </p>
                <p className="text-rose-700 font-semibold pt-0.5">
                  ⚠ முக்கியமான விதி: ஒரு பில் எண் ஒரு முறை மட்டுமே பயன்படுத்த முடியும். பிற கணக்குகளிலும் மீண்டும் பயன்படுத்த முடியாது.
                </p>
              </div>
            </div>

              {billError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{billError}</span>
                </div>
              )}

              {billSuccess && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{billSuccess}</span>
                </div>
              )}

              {/* Bill Entry Form */}
              <form onSubmit={handleSubmitBill} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                    Enter Bill Details (பில் விவரங்களை உள்ளிடவும்)
                  </h4>
                  {/* Quick Fill Test Buttons */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Quick Test:</span>
                    <button
                      type="button"
                      onClick={() => {
                        const randomNum = Math.floor(67800 + Math.random() * 32000);
                        setBillNumber(`SS-${randomNum}`);
                        setTotalAmount('500');
                        setBillDate(new Date().toISOString().slice(0, 10));
                        setBillError(null);
                      }}
                      className="px-2 py-0.5 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-800 text-[10px] font-bold transition-colors cursor-pointer"
                    >
                      ⚡ ₹500 (+5 SS Coins)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const randomNum = Math.floor(67800 + Math.random() * 32000);
                        setBillNumber(`SS-${randomNum}`);
                        setTotalAmount('1000');
                        setBillDate(new Date().toISOString().slice(0, 10));
                        setBillError(null);
                      }}
                      className="px-2 py-0.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[10px] font-bold transition-colors cursor-pointer"
                    >
                      ⚡ ₹1,000 (+10 SS Coins)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Bill Date */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Bill Date (பில் தேதி) *
                    </label>
                    <input
                      type="date"
                      required
                      value={billDate}
                      onChange={(e) => setBillDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold font-mono focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  {/* Bill Number */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Bill Number (பில் எண்) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. SS-67801 or 67820 (Min 67800)"
                      value={billNumber}
                      onChange={(e) => setBillNumber(e.target.value)}
                      className={`w-full px-3.5 py-2.5 bg-white border rounded-xl text-xs font-bold font-mono uppercase focus:outline-none ${
                        alreadyUsedBill
                          ? 'border-rose-300 text-rose-950 focus:border-rose-500'
                          : 'border-slate-200 focus:border-blue-500'
                      }`}
                    />
                  </div>
                </div>

                {/* Already Used Warning Notice */}
                {alreadyUsedBill && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs flex items-start gap-2 animate-fadeIn">
                    <Ban className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-rose-950">
                        This bill has already been used! ({alreadyUsedBill.prize.name})
                      </p>
                      <p className="text-[11px] text-rose-700 mt-0.5">
                        1 Bill = 1 Time Use across ALL options. Once used in Scratch Card or Bill to Claim SS Coin, it cannot be reused in any option.
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Total Amount */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Total Amount (மொத்த தொகை ₹) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="100"
                        step="1"
                        required
                        placeholder="e.g. 750"
                        value={totalAmount}
                        onChange={(e) => setTotalAmount(e.target.value)}
                        className="w-full pl-7 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold font-mono focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Card or Cash */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Payment Mode (கார்டு அல்லது ரொக்கம்) *
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cash')}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          paymentMethod === 'cash'
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-800 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Cash (ரொக்கம்)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('card')}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          paymentMethod === 'card'
                            ? 'bg-blue-50 border-blue-400 text-blue-800 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                        <span>Card / UPI</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Optional Bill Photo Upload Section */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-800">
                      Upload Store Bill Photo / Receipt Image (பில் புகைப்படம்)
                    </label>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Optional (விருப்பத்தேர்வு)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    பில் புகைப்படம் இருந்தால் பதிவேற்றலாம். புகைப்படம் இல்லாமலும் பில் எண் உள்ளிட்டு உடனே SS Coin பெறலாம்.
                  </p>

                  {!billImage ? (
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`border-2 border-dashed rounded-2xl p-4 text-center transition-all cursor-pointer ${
                        isDragging
                          ? 'border-blue-500 bg-blue-50/70 scale-[1.01]'
                          : 'border-slate-300 hover:border-blue-400 bg-white hover:bg-slate-50/60'
                      }`}
                      onClick={() => document.getElementById('bill-photo-file-input')?.click()}
                    >
                      <input
                        type="file"
                        id="bill-photo-file-input"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            handleProcessImageFile(e.target.files[0]);
                          }
                        }}
                        className="hidden"
                      />
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                          <UploadCloud className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">
                            Click to upload bill photo (Optional)
                          </p>
                          <p className="text-[10px] text-slate-500">
                            JPG, PNG, WebP • Auto-verification enabled
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-white border-2 border-emerald-300 shadow-xs flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                          <img
                            src={billImage}
                            alt="Bill Receipt Preview"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewModalImage(billImage);
                            }}
                            className="absolute inset-0 bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                            title="Preview Full Image"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                              <FileCheck className="w-3 h-3 text-emerald-600" />
                              <span>Bill Photo Attached ✓</span>
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-900 truncate mt-1">
                            {billImageName || 'Bill_Receipt_Image.jpg'}
                          </p>
                          <button
                            type="button"
                            onClick={() => setPreviewModalImage(billImage)}
                            className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1 mt-0.5 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Click to View Full Photo</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <label
                          htmlFor="bill-photo-change-input"
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                        >
                          Change
                        </label>
                        <input
                          type="file"
                          id="bill-photo-change-input"
                          accept="image/*"
                          capture="environment"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleProcessImageFile(e.target.files[0]);
                            }
                          }}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setBillImage(null);
                            setBillImageName(null);
                          }}
                          className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                          title="Remove Photo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Calculation preview */}
                {numAmount >= 100 && (
                  <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between text-xs">
                    <span className="text-blue-900 font-medium">SS Coins to be credited (100 Rs = 1 SS Coin):</span>
                    <span className="font-mono font-black text-emerald-700 text-sm">
                      +{calculatedPoints} SS Coins (= ₹{((calculatedPoints / 1000) * 100).toFixed(2)} Cash)
                    </span>
                  </div>
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmittingBill || Boolean(alreadyUsedBill) || !billNumber.trim() || numAmount < 100}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-black text-sm rounded-xl shadow-md shadow-blue-300 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Receipt className="w-4.5 h-4.5" />
                  <span>
                    {isSubmittingBill
                      ? 'Verifying & Adding SS Coins...'
                      : alreadyUsedBill
                      ? 'Bill Already Used (Cannot Re-submit)'
                      : `Submit Bill & Claim +${calculatedPoints > 0 ? calculatedPoints : 1} SS Coins`}
                  </span>
                </button>
              </form>

              {/* Previously Earned Bills List */}
              {customerEarnedBills.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Your Submitted Bills ({customerEarnedBills.length})
                  </h5>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl bg-white overflow-hidden max-h-56 overflow-y-auto">
                    {customerEarnedBills.map((b) => (
                      <div key={b.id} className="p-3 flex items-center justify-between text-xs gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {b.billImageUrl ? (
                            <button
                              type="button"
                              onClick={() => setPreviewModalImage(b.billImageUrl || null)}
                              className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shrink-0 relative group cursor-pointer"
                              title="View Bill Photo"
                            >
                              <img
                                src={b.billImageUrl}
                                alt={`Bill #${b.billNumber}`}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Eye className="w-3 h-3" />
                              </div>
                            </button>
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                              <Receipt className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-mono font-bold text-slate-900 truncate">
                              Bill #{b.billNumber} • ₹{b.billAmount.toFixed(0)} ({b.paymentMethod.toUpperCase()})
                            </p>
                            <p className="text-[10px] text-slate-400">
                              Date: {b.billDate} • Submitted on {new Date(b.submittedAt).toLocaleDateString()}
                              {b.billImageUrl && <span className="text-emerald-600 font-semibold ml-1.5">• Photo Attached ✓</span>}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 shrink-0">
                          +{b.pointsEarned} SS Coins
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

          {/* ======================================================== */}
          {/* OPTION 2: SOCIAL MEDIA EARN */}
          {/* ======================================================== */}
          {activeTab === 'social' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-pink-50/80 border border-pink-200 space-y-1">
                <div className="flex items-center gap-2">
                  <Share2 className="w-5 h-5 text-pink-600" />
                  <h4 className="text-sm font-black text-slate-900">
                    Social Media Earning Tasks (சோசியல் மீடியா டாஸ்க்குகள்)
                  </h4>
                </div>
                <p className="text-xs text-slate-600">
                  Complete each task to earn instant SS Coins. Each task can only be completed <strong>once</strong>. Completed tasks will be automatically removed from this list!
                </p>
              </div>

              {taskNotice && (
                <div
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                    taskNotice.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {taskNotice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <span>{taskNotice.text}</span>
                </div>
              )}

              {/* Tasks List */}
              {availableSocialTasks.length === 0 ? (
                <div className="p-8 text-center bg-emerald-50 rounded-2xl border border-emerald-200 space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-black text-emerald-900">
                    All Social Media Tasks Completed!
                  </h4>
                  <p className="text-xs text-emerald-700 max-w-sm mx-auto">
                    You have successfully subscribed to YouTube, followed Instagram, and saved 72993 99199. All points are already in your wallet.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {availableSocialTasks.map((task) => (
                    <div
                      key={task.key}
                      className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 shrink-0">
                          {task.icon}
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <h5 className="text-sm font-bold text-slate-900">{task.title}</h5>
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                              +{task.points} SS Coins
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">{task.description}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <a
                          href={task.actionUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors"
                        >
                          <span>{task.actionLabel}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>

                        <button
                          type="button"
                          disabled={isProcessingTask}
                          onClick={() => handleCompleteTask(task.key)}
                          className="px-3 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Claim +{task.points} SS Coins</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* OPTION 3: FEEDBACK EARN (GOOGLE REVIEW = 50 POINTS) */}
          {/* ======================================================== */}
          {activeTab === 'feedback' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-1">
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                  <h4 className="text-sm font-black text-slate-900">
                    Feedback & Google Review (கூகிள் ரிவ்யூ செய்து 50 SS Coins)
                  </h4>
                </div>
                <p className="text-xs text-slate-600">
                  Share your genuine 5-star experience with SS Super Market on Google Review and receive <strong>50 SS Coins</strong> instantly. Strictly one-time earning.
                </p>
              </div>

              {taskNotice && (
                <div
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                    taskNotice.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {taskNotice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <span>{taskNotice.text}</span>
                </div>
              )}

              {isGoogleReviewCompleted ? (
                <div className="p-8 text-center bg-emerald-50 rounded-2xl border border-emerald-200 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-emerald-900">
                      Feedback Task Completed! (+50 SS Coins Added)
                    </h4>
                    <p className="text-xs text-emerald-700 max-w-sm mx-auto mt-1">
                      Thank you for your valuable Google Review! Your 50 SS Coins have been successfully added to your wallet and can be used towards cash discount vouchers.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-white border border-amber-200 shadow-xs space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold shrink-0">
                      <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h5 className="text-sm font-black text-slate-900">
                          SS Super Market Google Review
                        </h5>
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                          Earn 50 SS Coins
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Click the link below, rate SS Super Market 5 stars on Google Maps, and press "Verify & Claim 50 SS Coins".
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <a
                      href="https://share.google/G4fFPUMagWpTiCNyi"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>1. Open Google Review Page</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                      type="button"
                      disabled={isProcessingTask}
                      onClick={() => handleCompleteTask('googleReview')}
                      className="flex-1 py-3 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs rounded-xl shadow-md shadow-amber-200 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>2. I Wrote Review (Claim 50 SS Coins)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* OPTION 4: BUY SS COINS (2 OPTIONS: CHARITY FUND & BUY SS COINS) */}
          {/* ======================================================== */}
          {activeTab === 'buy' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-1">
                <div className="flex items-center gap-2">
                  <Coins className="w-5 h-5 text-emerald-600" />
                  <h4 className="text-sm font-black text-slate-900">
                    SS Coin Programs (SS Coin திட்டங்கள்)
                  </h4>
                </div>
                <p className="text-xs text-slate-600">
                  Explore charity funding through community SS Coins and future SS Coin purchases.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1st Option: Charity Fund coming soon */}
                <div className="p-5 rounded-3xl bg-white border-2 border-slate-200 shadow-xs flex flex-col justify-between space-y-4 relative overflow-hidden">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                        <Heart className="w-6 h-6" />
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase tracking-wider">
                        Coming Soon
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Option 1</span>
                      <h4 className="text-base font-black text-slate-900 mt-0.5">
                        Charity Fund (தொண்டு நிதி)
                      </h4>
                      <p className="text-xs text-slate-500 mt-1">
                        Donate SS Coins to sponsor groceries for local orphanages, Annadhanam, and senior citizen assistance programs.
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <span className="text-xs font-bold text-rose-600 flex items-center gap-1">
                      <span>Charity Fund Coming Soon</span>
                      <Clock className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>

                {/* 2nd Option: BUY SS Coins coming soon */}
                <div className="p-5 rounded-3xl bg-white border-2 border-slate-200 shadow-xs flex flex-col justify-between space-y-4 relative overflow-hidden">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
                        <Coins className="w-6 h-6" />
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider">
                        Coming Soon
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Option 2</span>
                      <h4 className="text-base font-black text-slate-900 mt-0.5">
                        Buy SS Coins (SS Coin வாங்க)
                      </h4>
                      <p className="text-xs text-slate-500 mt-1">
                        Buy extra SS Coins packages at special promotional discounts to instantly convert into cash discount vouchers for your shopping.
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <span className="text-xs font-bold text-amber-600 flex items-center gap-1">
                      <span>BUY SS Coins Coming Soon</span>
                      <Clock className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium">SS Super Market SS Coin Hub</span>
          <span className="font-mono font-bold text-slate-700">100 Rs = 1 SS Coin • 1,000 SS Coins = ₹100 Cash</span>
        </div>
      </div>

      {/* Bill Photo Preview Lightbox Modal */}
      {previewModalImage && (
        <div className="fixed inset-0 z-[110] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="relative max-w-xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-bold uppercase tracking-wider">Store Bill Photo Preview</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalImage(null)}
                className="p-1 rounded-full hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 max-h-[70vh] overflow-auto flex items-center justify-center bg-slate-950">
              <img
                src={previewModalImage}
                alt="Full Bill Photo"
                referrerPolicy="no-referrer"
                className="max-h-[65vh] w-auto max-w-full rounded-lg object-contain shadow-lg"
              />
            </div>
            <div className="p-3 bg-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>SS Super Market Purchase Receipt</span>
              <button
                type="button"
                onClick={() => setPreviewModalImage(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
