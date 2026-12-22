import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  QrCode,
  Smartphone,
  CreditCard,
  Banknote,
  Building2,
  Copy,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  X,
  Lock,
  Sparkles,
  Settings,
  HelpCircle,
  Info
} from 'lucide-react';
import {
  buildBackendGpayIntentUri,
  buildBackendUpiUri,
  getDynamicPaymentQrUrl,
  verifyGatewayPayment,
  getPaymentGatewayConfig,
  PAYMENT_GATEWAY_CHANGE_EVENT,
  PaymentConfirmationResult
} from '../../utils/paymentGateway';
import { PaymentGatewayConfig } from '../../types';
import { PaymentGatewayEditorModal } from './PaymentGatewayEditorModal';

interface PaymentGatewayModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  amount: number;
  customerName?: string;
  customerPhone?: string;
  itemCount?: number;
  purposeTitle?: string;
  onPaymentSuccess: (result: PaymentConfirmationResult) => void;
  allowCash?: boolean;
  showAdminEditButton?: boolean;
}

type TabMode = 'gpay' | 'upi_qr' | 'cash' | 'card' | 'bank' | 'razorpay';

export const PaymentGatewayModal: React.FC<PaymentGatewayModalProps> = ({
  isOpen,
  onClose,
  orderId,
  amount,
  customerName,
  customerPhone,
  itemCount,
  purposeTitle = 'SS Super Market Order Payment',
  onPaymentSuccess,
  allowCash = false,
  showAdminEditButton = true
}) => {
  const [gatewayConfig, setGatewayConfig] = useState<PaymentGatewayConfig>(() => getPaymentGatewayConfig());
  const [activeTab, setActiveTab] = useState<TabMode>('gpay');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [confirmedResult, setConfirmedResult] = useState<PaymentConfirmationResult | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [utrInput, setUtrInput] = useState('');
  const [countdown, setCountdown] = useState(4);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  // Sync with payment gateway configuration changes
  useEffect(() => {
    const handleConfigChange = (e: any) => {
      setGatewayConfig(e.detail || getPaymentGatewayConfig());
    };
    window.addEventListener(PAYMENT_GATEWAY_CHANGE_EVENT, handleConfigChange);
    return () => window.removeEventListener(PAYMENT_GATEWAY_CHANGE_EVENT, handleConfigChange);
  }, []);

  // Update initial tab based on enabled methods
  useEffect(() => {
    if (isOpen) {
      const cfg = getPaymentGatewayConfig();
      setGatewayConfig(cfg);
      if (cfg.isGpayEnabled) {
        setActiveTab('gpay');
      } else if (cfg.isUpiQrEnabled) {
        setActiveTab('upi_qr');
      } else if (allowCash && cfg.isCashEnabled) {
        setActiveTab('cash');
      } else if (cfg.isCardEnabled) {
        setActiveTab('card');
      }
    }
  }, [isOpen, allowCash]);

  // Dynamic QR Code URL & Intent URIs generated from active config
  const qrCodeUrl = getDynamicPaymentQrUrl(amount, orderId, `SS Mart ${orderId}`, gatewayConfig);
  const gpayUri = buildBackendGpayIntentUri(amount, orderId, undefined, gatewayConfig);
  const generalUpiUri = buildBackendUpiUri(amount, orderId, undefined, gatewayConfig);

  // Auto countdown after payment confirmation before auto-advancing
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isConfirmed && countdown > 0) {
      timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    } else if (isConfirmed && countdown === 0 && confirmedResult) {
      onPaymentSuccess(confirmedResult);
    }
    return () => clearTimeout(timer);
  }, [isConfirmed, countdown, confirmedResult, onPaymentSuccess]);

  if (!isOpen) return null;

  const handleLaunchGPay = () => {
    // Attempt deep-link to Google Pay app
    window.location.href = gpayUri;
  };

  const handleCopyUpiId = () => {
    navigator.clipboard.writeText(gatewayConfig.upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleConfirmPayment = async (method: TabMode) => {
    if (gatewayConfig.requireManualUtr && method !== 'cash') {
      const cleanUtr = utrInput.trim();
      if (!cleanUtr || cleanUtr.length < 8) {
        alert('Please enter your 12-digit UPI Transaction / UTR number from your payment app.');
        return;
      }
    }

    setIsVerifying(true);
    try {
      const res = await verifyGatewayPayment(amount, orderId, method as any, utrInput, gatewayConfig);
      setIsVerifying(false);
      setIsConfirmed(true);
      setConfirmedResult(res);
    } catch (e) {
      setIsVerifying(false);
      alert('Payment verification failed. Please try again.');
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-fadeIn overflow-y-auto">
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-left my-auto relative animate-scaleUp">
          {/* Top Gradient Ribbon */}
          <div className="h-2 bg-gradient-to-r from-blue-600 via-[#E6007E] to-emerald-500" />

          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/90">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-xs">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-slate-900">
                    Secured Payment Gateway
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" /> 256-Bit SSL
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-slate-500">
                  {gatewayConfig.merchantName} Checkout (பாதுகாப்பான கட்டண முறை)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {showAdminEditButton && !isConfirmed && (
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(true)}
                  className="p-1.5 rounded-xl hover:bg-blue-50 text-slate-400 hover:text-blue-700 transition-colors cursor-pointer"
                  title="Edit Payment Gateway Settings (கட்டண நுழைவாயில் திருத்தம்)"
                >
                  <Settings className="w-4 h-4" />
                </button>
              )}

              {!isConfirmed && (
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          {/* Test Mode Banner if active */}
          {gatewayConfig.testMode && !isConfirmed && (
            <div className="bg-amber-500 text-slate-950 px-4 py-1.5 text-[11px] font-black flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                SANDBOX SIMULATION MODE ACTIVE (சோதனை முறை)
              </span>
              <button
                type="button"
                onClick={() => setIsEditorOpen(true)}
                className="underline hover:text-white cursor-pointer"
              >
                Change
              </button>
            </div>
          )}

          {/* Main Content Area */}
          <div className="p-5 sm:p-6 space-y-5">
            {/* Order Summary Strip */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between shadow-md">
              <div>
                <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider block">
                  {purposeTitle} • Ref: {orderId}
                </span>
                <span className="text-xs text-slate-300 font-medium">
                  {customerName ? `${customerName} • ` : ''}
                  {itemCount ? `${itemCount} items` : 'Live Order'}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-300 block uppercase font-bold">Payable Amount</span>
                <span className="text-2xl font-black text-emerald-400 font-mono tracking-tight">
                  ₹{amount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* PAYMENT CONFIRMED SCREEN */}
            {isConfirmed && confirmedResult ? (
              <div className="py-6 text-center space-y-4 animate-fadeIn">
                <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center animate-bounce shadow-inner">
                  <CheckCircle2 className="w-10 h-10" />
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    Payment Verified &amp; Confirmed (பணம் பெறப்பட்டது)
                  </span>
                  <h4 className="text-2xl font-black text-slate-900 pt-1">
                    ₹{amount.toLocaleString('en-IN')} Received!
                  </h4>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto">
                    {confirmedResult.statusMessage}
                  </p>
                </div>

                {/* Receipt Details Box */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-left max-w-md mx-auto space-y-1.5 font-mono">
                  <div className="flex justify-between text-slate-600">
                    <span>Merchant:</span>
                    <strong className="text-slate-900">{confirmedResult.merchantName}</strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Transaction ID:</span>
                    <span className="font-bold text-slate-900">{confirmedResult.transactionId}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Bank UTR:</span>
                    <span className="font-bold text-slate-900">{confirmedResult.utrNumber}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Method:</span>
                    <span className="font-bold text-blue-700 capitalize">{confirmedResult.paymentMethod}</span>
                  </div>
                </div>

                {/* Next Step Button with auto countdown */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onPaymentSuccess(confirmedResult)}
                    className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Continue to Order Confirmation ({countdown}s)</span>
                  </button>
                </div>
              </div>
            ) : isVerifying ? (
              /* VERIFYING LOADING STATE */
              <div className="py-12 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin flex items-center justify-center">
                  <RefreshCw className="w-6 h-6 text-blue-600 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-900">
                    Verifying Payment with Google Pay &amp; NPCI...
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Connecting to bank network to confirm credit of ₹{amount}. Please do not close or refresh.
                  </p>
                </div>
              </div>
            ) : (
              /* PAYMENT OPTIONS SELECTOR & VIEW */
              <div className="space-y-4">
                {/* Tabs */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {gatewayConfig.isGpayEnabled && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('gpay')}
                      className={`p-2.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        activeTab === 'gpay'
                          ? 'bg-blue-50 border-blue-600 text-blue-800 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-black">
                        G
                      </div>
                      <span>Google Pay (GPay)</span>
                    </button>
                  )}

                  {gatewayConfig.isUpiQrEnabled && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('upi_qr')}
                      className={`p-2.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        activeTab === 'upi_qr'
                          ? 'bg-purple-50 border-purple-600 text-purple-800 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <QrCode className="w-4 h-4 text-purple-600" />
                      <span>Scan UPI QR</span>
                    </button>
                  )}

                  {allowCash && gatewayConfig.isCashEnabled && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('cash')}
                      className={`p-2.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        activeTab === 'cash'
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-800 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Banknote className="w-4 h-4 text-emerald-600" />
                      <span>Cash at Counter</span>
                    </button>
                  )}

                  {gatewayConfig.isCardEnabled && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('card')}
                      className={`p-2.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        activeTab === 'card'
                          ? 'bg-indigo-50 border-indigo-600 text-indigo-800 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <CreditCard className="w-4 h-4 text-indigo-600" />
                      <span>Card / Net Banking</span>
                    </button>
                  )}

                  {gatewayConfig.bankAccountNumber && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('bank')}
                      className={`p-2.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        activeTab === 'bank'
                          ? 'bg-cyan-50 border-cyan-600 text-cyan-800 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Building2 className="w-4 h-4 text-cyan-600" />
                      <span>Bank NEFT</span>
                    </button>
                  )}
                </div>

                {/* TAB 1: GOOGLE PAY (GPAY) */}
                {activeTab === 'gpay' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/50 border border-blue-200/80 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-white border border-blue-200 flex items-center justify-center shadow-xs">
                          <span className="font-black text-sm bg-gradient-to-r from-blue-600 via-red-500 to-amber-500 bg-clip-text text-transparent">
                            GPay
                          </span>
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-slate-900">
                            Pay with Google Pay (கூகுள் பே)
                          </h4>
                          <p className="text-[11px] text-slate-500 font-medium">
                            Official Store UPI • Instant Bank Verification
                          </p>
                        </div>
                      </div>

                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        Zero Charges
                      </span>
                    </div>

                    {/* 1-Tap Google Pay Action */}
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={handleLaunchGPay}
                        className="w-full py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-black text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 border border-slate-800"
                      >
                        <Smartphone className="w-4 h-4 text-blue-400" />
                        <span>Open Google Pay App (₹{amount.toLocaleString('en-IN')})</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-70 ml-1" />
                      </button>
                      <p className="text-[11px] text-slate-500 text-center font-medium">
                        Tapping above opens Google Pay with the exact bill amount pre-filled.
                      </p>
                    </div>

                    {/* Merchant Verified Badge */}
                    <div className="p-3 rounded-xl bg-white border border-blue-100 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <div>
                          <span className="font-bold text-slate-800 block">
                            {gatewayConfig.merchantName} • Verified Merchant
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            UPI: {gatewayConfig.hidePhoneInCustomerUI ? 'Protected Gateway' : gatewayConfig.upiId}
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200">
                        ✓ Auto-Linked
                      </span>
                    </div>

                    {/* Optional UTR input if required */}
                    {gatewayConfig.requireManualUtr && (
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700 block">
                          Bank UTR / UPI Ref ID (12 Digits) *
                        </label>
                        <input
                          type="text"
                          value={utrInput}
                          onChange={(e) => setUtrInput(e.target.value.replace(/\D/g, '').slice(0, 12))}
                          placeholder="e.g. 426812345678"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs font-bold"
                        />
                      </div>
                    )}

                    {/* Confirmation trigger */}
                    <div className="pt-2 border-t border-blue-200/60 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">
                          Paid via Google Pay? (பணம் செலுத்திவிட்டீர்களா?)
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleConfirmPayment('gpay')}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>I Have Completed Payment in Google Pay (சரிபார்)</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 2: DYNAMIC UPI QR SCAN */}
                {activeTab === 'upi_qr' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-purple-50/50 border border-purple-200/80 space-y-4 text-center">
                    <div>
                      <h4 className="text-xs font-black text-slate-900">
                        Scan Store QR with Any UPI App
                      </h4>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Google Pay, PhonePe, Paytm, BHIM, Cred
                      </p>
                    </div>

                    {/* Dynamic QR Code Box */}
                    <div className="inline-block p-3 rounded-2xl bg-white border-2 border-purple-200 shadow-sm relative group">
                      <img
                        src={qrCodeUrl}
                        alt={`${gatewayConfig.merchantName} Payment QR`}
                        className="w-44 h-44 sm:w-48 sm:h-48 object-contain rounded-xl mx-auto"
                        loading="lazy"
                      />
                      <div className="mt-2 text-center">
                        <span className="text-xs font-black text-slate-900 font-mono">
                          ₹{amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    {/* Copy UPI Button */}
                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        onClick={handleCopyUpiId}
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-purple-700 bg-white border border-purple-200 px-3 py-1.5 rounded-xl hover:bg-purple-50 cursor-pointer shadow-2xs"
                      >
                        {copiedUpi ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">UPI ID Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy UPI ID ({gatewayConfig.hidePhoneInCustomerUI ? 'Official VPA' : gatewayConfig.upiId})</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Info note */}
                    <p className="text-[11px] text-slate-600 font-medium max-w-xs mx-auto">
                      Scan using your Google Pay / PhonePe camera. Payment will be credited directly to <strong>{gatewayConfig.merchantName}</strong>.
                    </p>

                    {/* Optional UTR input if required */}
                    {gatewayConfig.requireManualUtr && (
                      <div className="space-y-1 text-left max-w-xs mx-auto">
                        <label className="text-[11px] font-bold text-slate-700 block">
                          Bank UTR / UPI Ref ID (12 Digits) *
                        </label>
                        <input
                          type="text"
                          value={utrInput}
                          onChange={(e) => setUtrInput(e.target.value.replace(/\D/g, '').slice(0, 12))}
                          placeholder="e.g. 426812345678"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs font-bold"
                        />
                      </div>
                    )}

                    {/* Confirm Button */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => handleConfirmPayment('upi_qr')}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Payment Sent! Verify &amp; Complete Order</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 3: CASH AT COUNTER (FOR POS / BILLING) */}
                {activeTab === 'cash' && allowCash && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                    <div className="flex items-center gap-2">
                      <Banknote className="w-5 h-5 text-emerald-600" />
                      <div>
                        <h4 className="text-xs font-black text-slate-900">
                          Cash Payment at Counter (ரொக்கம்)
                        </h4>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Collect physical currency notes at POS desk
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-emerald-100 flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">Exact Due:</span>
                      <strong className="text-base font-black text-emerald-700 font-mono">
                        ₹{amount.toLocaleString('en-IN')}
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleConfirmPayment('cash')}
                      className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm Cash Received &amp; Print Bill</span>
                    </button>
                  </div>
                )}

                {/* TAB 4: CARD / NETBANKING */}
                {activeTab === 'card' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-3">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-indigo-600" />
                      <div>
                        <h4 className="text-xs font-black text-slate-900">
                          Debit / Credit Card &amp; Net Banking
                        </h4>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Swipe / Tap on POS EDC Machine or Online Card
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-indigo-100 flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">Card Charge Amount:</span>
                      <strong className="text-base font-black text-indigo-700 font-mono">
                        ₹{amount.toLocaleString('en-IN')}
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleConfirmPayment('card')}
                      className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm Card Swiped &amp; Verified</span>
                    </button>
                  </div>
                )}

                {/* TAB 5: BANK NEFT / IMPS */}
                {activeTab === 'bank' && gatewayConfig.bankAccountNumber && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-cyan-50/60 border border-cyan-200 space-y-3">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-cyan-600" />
                      <div>
                        <h4 className="text-xs font-black text-slate-900">
                          Direct Bank Transfer (NEFT / IMPS)
                        </h4>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Transfer directly to store current account
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-cyan-100 space-y-1.5 text-xs font-mono">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Bank:</span>
                        <strong className="text-slate-900">{gatewayConfig.bankName}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Account No:</span>
                        <strong className="text-slate-900">{gatewayConfig.bankAccountNumber}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">IFSC:</span>
                        <strong className="text-blue-700">{gatewayConfig.bankIfsc}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Beneficiary:</span>
                        <strong className="text-slate-900">{gatewayConfig.accountHolderName || gatewayConfig.merchantName}</strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleConfirmPayment('bank')}
                      className="w-full py-3 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm NEFT / IMPS Transfer</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer info with Edit Gateway link */}
          <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-medium px-4">
            <span>{gatewayConfig.merchantName} Secure Payments • 256-Bit SSL</span>
            {showAdminEditButton && !isConfirmed && (
              <button
                type="button"
                onClick={() => setIsEditorOpen(true)}
                className="text-blue-600 hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                <Settings className="w-3 h-3" />
                <span>Edit Gateway</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Embedded Payment Gateway Settings Editor Modal */}
      {isEditorOpen && (
        <PaymentGatewayEditorModal
          isOpen={isEditorOpen}
          onClose={() => setIsEditorOpen(false)}
          onSaved={(newCfg) => {
            setGatewayConfig(newCfg);
          }}
        />
      )}
    </>
  );
};
