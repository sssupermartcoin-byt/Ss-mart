import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  CreditCard,
  QrCode,
  Smartphone,
  Banknote,
  Building2,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Upload,
  ExternalLink,
  Sparkles,
  Lock,
  X,
  Play,
  Copy,
  Info
} from 'lucide-react';
import { PaymentGatewayConfig } from '../../types';
import {
  getPaymentGatewayConfig,
  savePaymentGatewayConfig,
  resetPaymentGatewayConfig,
  buildBackendUpiUri,
  buildBackendGpayIntentUri,
  getDynamicPaymentQrUrl,
  DEFAULT_PAYMENT_GATEWAY_CONFIG
} from '../../utils/paymentGateway';
import { PaymentGatewayModal } from './PaymentGatewayModal';

interface PaymentGatewayEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (config: PaymentGatewayConfig) => void;
}

export const PaymentGatewayEditorModal: React.FC<PaymentGatewayEditorModalProps> = ({
  isOpen,
  onClose,
  onSaved
}) => {
  const [config, setConfig] = useState<PaymentGatewayConfig>(() => getPaymentGatewayConfig());
  const [activeTab, setActiveTab] = useState<'upi' | 'methods' | 'qr' | 'bank' | 'security'>('upi');
  const [showSecret, setShowSecret] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [testAmount, setTestAmount] = useState<number>(100);

  // Sync state when modal opens
  useEffect(() => {
    if (isOpen) {
      setConfig(getPaymentGatewayConfig());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFieldChange = <K extends keyof PaymentGatewayConfig>(key: K, value: PaymentGatewayConfig[K]) => {
    setConfig((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!config.upiId.trim()) {
      alert('Please provide a valid UPI ID (e.g. 7299399199@okbizaxis)');
      return;
    }

    const saved = savePaymentGatewayConfig(config);
    setConfig(saved);
    if (onSaved) onSaved(saved);
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 3000);
  };

  const handleReset = () => {
    if (window.confirm('Reset payment gateway settings to original SS Super Market defaults (7299399199@okbizaxis)?')) {
      const def = resetPaymentGatewayConfig();
      setConfig(def);
      if (onSaved) onSaved(def);
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
    }
  };

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('File size too large. Please select an image under 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const base64 = uploadEvent.target?.result as string;
      if (base64) {
        handleFieldChange('customQrImageUrl', base64);
        handleFieldChange('qrCodeStyle', 'custom_image');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(config.upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const previewUpiUri = buildBackendUpiUri(testAmount, 'TEST-100', 'Test Payment', config);
  const previewQrUrl = getDynamicPaymentQrUrl(testAmount, 'TEST-100', 'Test Payment', config);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl max-w-4xl w-full overflow-hidden text-left my-auto relative animate-scaleUp flex flex-col max-h-[92vh]">
        {/* Top Gradient Banner */}
        <div className="h-2.5 bg-gradient-to-r from-blue-600 via-[#E6007E] to-emerald-500 shrink-0" />

        {/* Modal Header */}
        <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/90 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-fuchsia-600 text-white flex items-center justify-center shadow-md">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-lg font-black text-slate-900">
                  Edit Payment Gateway
                </h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                  UPI &amp; GPay Engine
                </span>
                {config.testMode ? (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 animate-pulse">
                    SANDBOX TEST MODE
                  </span>
                ) : (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                    LIVE PRODUCTION
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Configure UPI ID, Merchant name, QR Codes, and customer payment methods. (கட்டண நுழைவாயில் திருத்தம்)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsTestModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 font-bold text-xs transition-colors cursor-pointer"
              title="Test Gateway Modal"
            >
              <Play className="w-3.5 h-3.5 text-purple-700" />
              <span>Simulate Checkout</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Success Toast */}
        {showSuccessToast && (
          <div className="bg-emerald-600 text-white px-4 py-2.5 text-xs font-bold flex items-center justify-between animate-fadeIn shrink-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>Payment gateway settings updated and applied across store &amp; POS billing!</span>
            </div>
            <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-md">Saved</span>
          </div>
        )}

        {/* Modal Body: Tabs & Form */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Sub Navigation Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('upi')}
              className={`px-3.5 py-2 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'upi'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>1. Merchant &amp; UPI ID</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('methods')}
              className={`px-3.5 py-2 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'methods'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>2. Payment Methods</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('qr')}
              className={`px-3.5 py-2 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'qr'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>3. QR Code Style</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('bank')}
              className={`px-3.5 py-2 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'bank'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>4. Bank Account</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('security')}
              className={`px-3.5 py-2 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'security'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Lock className="w-4 h-4" />
              <span>5. Security &amp; Test Mode</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Form Column */}
            <div className="lg:col-span-7 space-y-5">
              {/* TAB 1: UPI & MERCHANT CREDENTIALS */}
              {activeTab === 'upi' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-200/80 flex items-start gap-3">
                    <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-900 leading-relaxed font-medium">
                      All online payments made via Google Pay, PhonePe, Paytm, or UPI QR codes will be credited directly to this UPI VPA.
                    </p>
                  </div>

                  {/* Primary UPI ID */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-800 flex items-center justify-between">
                      <span>Primary Merchant UPI ID (VPA) *</span>
                      <span className="text-[10px] text-blue-600 font-bold">Required for GPay &amp; QR</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={config.upiId}
                        onChange={(e) => handleFieldChange('upiId', e.target.value.trim())}
                        placeholder="7299399199@okbizaxis"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 text-[11px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer flex items-center gap-1"
                      >
                        {copiedUpi ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    {/* Common UPI Handles suggestion */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <span className="text-[10px] text-slate-400 font-bold">Presets:</span>
                      {['@okbizaxis', '@oksbi', '@okhdfcbank', '@paytm', '@ybl'].map((handle) => (
                        <button
                          key={handle}
                          type="button"
                          onClick={() => {
                            const prefix = config.upiId.split('@')[0] || config.merchantPhone || '7299399199';
                            handleFieldChange('upiId', `${prefix}${handle}`);
                          }}
                          className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 border border-slate-200 cursor-pointer"
                        >
                          {handle}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Merchant Display Name */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-800">
                      Merchant Business Display Name *
                    </label>
                    <input
                      type="text"
                      value={config.merchantName}
                      onChange={(e) => handleFieldChange('merchantName', e.target.value)}
                      placeholder="SS SUPER MARKET"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-bold text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none"
                    />
                    <p className="text-[11px] text-slate-400">
                      This name will appear on the customer&apos;s Google Pay and bank transaction statement.
                    </p>
                  </div>

                  {/* Merchant Phone Number */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-800">
                      Merchant Notification Mobile / WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={config.merchantPhone}
                      onChange={(e) => handleFieldChange('merchantPhone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="7299399199"
                      maxLength={10}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none"
                    />
                  </div>

                  {/* Confidential Routing Toggle */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">
                        Privacy Shield: Hide Phone Number in Customer UI
                      </span>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Keeps merchant phone confidential. Only displays verified merchant branding to shoppers.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
                      <input
                        type="checkbox"
                        checked={config.hidePhoneInCustomerUI}
                        onChange={(e) => handleFieldChange('hidePhoneInCustomerUI', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 2: PAYMENT METHODS TOGGLES */}
              {activeTab === 'methods' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500 font-medium">
                    Choose which payment options customers can select at checkout:
                  </p>

                  {/* Method 1: Google Pay */}
                  <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between hover:border-blue-300 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
                        G
                      </div>
                      <div>
                        <span className="text-xs font-black text-slate-900 block">
                          Google Pay (GPay) 1-Tap Deep Link
                        </span>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Opens GPay app directly on customer&apos;s mobile device with amount pre-filled
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.isGpayEnabled}
                      onChange={(e) => handleFieldChange('isGpayEnabled', e.target.checked)}
                      className="w-5 h-5 text-blue-600 rounded cursor-pointer accent-blue-600"
                    />
                  </div>

                  {/* Method 2: UPI QR Scan */}
                  <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between hover:border-purple-300 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
                        <QrCode className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-black text-slate-900 block">
                          Scan UPI QR Code (All UPI Apps)
                        </span>
                        <p className="text-[11px] text-slate-500 font-medium">
                          PhonePe, Paytm, BHIM, Cred, and all bank UPI scanner apps
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.isUpiQrEnabled}
                      onChange={(e) => handleFieldChange('isUpiQrEnabled', e.target.checked)}
                      className="w-5 h-5 text-purple-600 rounded cursor-pointer accent-purple-600"
                    />
                  </div>

                  {/* Method 3: Cash at Counter / COD */}
                  <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between hover:border-emerald-300 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
                        <Banknote className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-black text-slate-900 block">
                          Cash on Delivery (COD) / POS Cash Counter
                        </span>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Physical cash collection upon delivery or at retail POS desk
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.isCashEnabled}
                      onChange={(e) => handleFieldChange('isCashEnabled', e.target.checked)}
                      className="w-5 h-5 text-emerald-600 rounded cursor-pointer accent-emerald-600"
                    />
                  </div>

                  {/* Method 4: Cards & EDC */}
                  <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between hover:border-indigo-300 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
                        <CreditCard className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-black text-slate-900 block">
                          Debit &amp; Credit Cards / POS EDC Machine
                        </span>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Card swipe, tap to pay, and net banking options
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.isCardEnabled}
                      onChange={(e) => handleFieldChange('isCardEnabled', e.target.checked)}
                      className="w-5 h-5 text-indigo-600 rounded cursor-pointer accent-indigo-600"
                    />
                  </div>

                  {/* Method 5: Razorpay Gateway */}
                  <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-800 text-white flex items-center justify-center font-black text-xs shadow-xs">
                          RZ
                        </div>
                        <div>
                          <span className="text-xs font-black text-slate-900 block">
                            Razorpay Payment Gateway API
                          </span>
                          <p className="text-[11px] text-slate-500 font-medium">
                            Accept Cards, Netbanking, Wallets &amp; EMI via Razorpay Checkout
                          </p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={config.isRazorpayEnabled}
                        onChange={(e) => handleFieldChange('isRazorpayEnabled', e.target.checked)}
                        className="w-5 h-5 text-blue-800 rounded cursor-pointer accent-blue-800"
                      />
                    </div>

                    {config.isRazorpayEnabled && (
                      <div className="pt-2 border-t border-slate-200 space-y-3 animate-fadeIn">
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 block mb-1">
                            Razorpay Key ID (rzp_live_... or rzp_test_...)
                          </label>
                          <input
                            type="text"
                            value={config.razorpayKeyId || ''}
                            onChange={(e) => handleFieldChange('razorpayKeyId', e.target.value.trim())}
                            placeholder="rzp_live_xxxxxxxxxxxxxxxx"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs font-bold"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-bold text-slate-700">
                              Razorpay Key Secret
                            </label>
                            <button
                              type="button"
                              onClick={() => setShowSecret(!showSecret)}
                              className="text-[10px] text-blue-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              {showSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              <span>{showSecret ? 'Hide' : 'Reveal'}</span>
                            </button>
                          </div>
                          <input
                            type={showSecret ? 'text' : 'password'}
                            value={config.razorpayKeySecret || ''}
                            onChange={(e) => handleFieldChange('razorpayKeySecret', e.target.value.trim())}
                            placeholder="Enter Key Secret"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs font-bold"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: QR CODE STYLING */}
              {activeTab === 'qr' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-800 block">
                      QR Code Generation Style
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => handleFieldChange('qrCodeStyle', 'dynamic')}
                        className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                          config.qrCodeStyle === 'dynamic'
                            ? 'bg-blue-50 border-blue-600 text-blue-900 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <Sparkles className="w-4 h-4 text-blue-600" />
                          <strong className="text-xs font-black">Dynamic Bill Amount QR</strong>
                        </div>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Generates exact bill total into QR automatically. Customer doesn&apos;t need to type amount.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleFieldChange('qrCodeStyle', 'custom_image')}
                        className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                          config.qrCodeStyle === 'custom_image'
                            ? 'bg-purple-50 border-purple-600 text-purple-900 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <Upload className="w-4 h-4 text-purple-600" />
                          <strong className="text-xs font-black">Static Store Standee QR</strong>
                        </div>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Upload physical Google Pay / BharatPe standee photo for customers to scan.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Custom QR image upload / link */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <span className="text-xs font-bold text-slate-800 block">
                      Upload Custom Standee QR Image (Optional)
                    </span>

                    <div className="flex items-center gap-3">
                      <label className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold cursor-pointer transition-colors flex items-center gap-2 shadow-xs">
                        <Upload className="w-4 h-4" />
                        <span>Choose QR Image File</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleQrUpload}
                          className="hidden"
                        />
                      </label>
                      {config.customQrImageUrl && (
                        <button
                          type="button"
                          onClick={() => handleFieldChange('customQrImageUrl', '')}
                          className="text-xs text-rose-600 font-bold hover:underline cursor-pointer"
                        >
                          Remove Custom QR
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">
                        Or enter Image URL:
                      </label>
                      <input
                        type="url"
                        value={config.customQrImageUrl || ''}
                        onChange={(e) => handleFieldChange('customQrImageUrl', e.target.value.trim())}
                        placeholder="https://example.com/store-gpay-qr.jpg"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: BANK ACCOUNT DETAILS (NEFT/IMPS) */}
              {activeTab === 'bank' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-500 font-medium">
                    Store bank account details for direct B2B transfers, vendor invoices, or high-value orders:
                  </p>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-800">Bank Name</label>
                    <input
                      type="text"
                      value={config.bankName || ''}
                      onChange={(e) => handleFieldChange('bankName', e.target.value)}
                      placeholder="Axis Bank"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-bold text-sm text-slate-900 focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-800">Account Holder Name</label>
                    <input
                      type="text"
                      value={config.accountHolderName || ''}
                      onChange={(e) => handleFieldChange('accountHolderName', e.target.value)}
                      placeholder="SS Super Market"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-bold text-sm text-slate-900 focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-800">Account Number</label>
                      <input
                        type="text"
                        value={config.bankAccountNumber || ''}
                        onChange={(e) => handleFieldChange('bankAccountNumber', e.target.value)}
                        placeholder="921020012345678"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-sm text-slate-900 focus:border-blue-600 outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-800">IFSC Code</label>
                      <input
                        type="text"
                        value={config.bankIfsc || ''}
                        onChange={(e) => handleFieldChange('bankIfsc', e.target.value.toUpperCase())}
                        placeholder="UTIB0000123"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-sm text-slate-900 uppercase focus:border-blue-600 outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: SECURITY & TEST MODE */}
              {activeTab === 'security' && (
                <div className="space-y-4">
                  {/* Sandbox / Test Mode Toggle */}
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-black text-amber-950 block">
                        Sandbox / Test Simulation Mode
                      </span>
                      <p className="text-[11px] text-amber-800 font-medium">
                        When enabled, staff can test checkouts without making real bank debits. A &ldquo;Test Mode&rdquo; badge appears.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
                      <input
                        type="checkbox"
                        checked={config.testMode}
                        onChange={(e) => handleFieldChange('testMode', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                    </label>
                  </div>

                  {/* Require 12-digit UTR verification */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">
                        Require Customer 12-Digit UPI UTR Input
                      </span>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Shoppers must type their bank transaction reference (UTR) before order confirmation is finalized.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
                      <input
                        type="checkbox"
                        checked={config.requireManualUtr}
                        onChange={(e) => handleFieldChange('requireManualUtr', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  {/* Note Prefix */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-800">
                      Payment Note / Description Prefix
                    </label>
                    <input
                      type="text"
                      value={config.notePrefix || ''}
                      onChange={(e) => handleFieldChange('notePrefix', e.target.value)}
                      placeholder="SS Mart"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-bold text-sm text-slate-900 focus:border-blue-600 outline-none"
                    />
                    <p className="text-[11px] text-slate-400">
                      Pre-filled note sent with UPI intent (e.g. &ldquo;SS Mart #ORD-9821&rdquo;).
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Live Interactive Preview Column (Right Side) */}
            <div className="lg:col-span-5 bg-gradient-to-b from-slate-900 to-slate-950 text-white rounded-3xl p-5 border border-slate-800 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-black uppercase tracking-wider text-slate-300">
                    Live Gateway Preview
                  </span>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/80 px-2 py-0.5 rounded-md">
                  Active VPA
                </span>
              </div>

              {/* Merchant Card */}
              <div className="bg-slate-800/80 rounded-2xl p-3.5 border border-slate-700/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-bold">Store Business Name</span>
                  <span className="text-xs font-black text-white">{config.merchantName || 'SS SUPER MARKET'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-bold">UPI VPA Target</span>
                  <span className="text-xs font-mono font-bold text-blue-400 truncate max-w-[170px]">
                    {config.upiId || '7299399199@okbizaxis'}
                  </span>
                </div>
                {config.bankName && (
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 font-bold">Bank</span>
                    <span className="text-xs font-bold text-slate-200">{config.bankName}</span>
                  </div>
                )}
              </div>

              {/* Interactive QR Code Preview */}
              <div className="text-center space-y-2">
                <div className="inline-block p-3 rounded-2xl bg-white border-2 border-slate-700 shadow-md">
                  <img
                    src={previewQrUrl}
                    alt="Preview Payment QR"
                    className="w-36 h-36 object-contain rounded-lg mx-auto"
                  />
                  <div className="mt-1 text-slate-900 font-mono font-black text-xs">
                    ₹{testAmount}.00
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2">
                  <span className="text-[11px] text-slate-400">Test Amount:</span>
                  {[50, 100, 500].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTestAmount(amt)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md border cursor-pointer ${
                        testAmount === amt
                          ? 'bg-blue-600 text-white border-blue-500'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Launch Test Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setIsTestModalOpen(true)}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Launch Interactive Checkout Simulator</span>
                </button>
                <p className="text-[10px] text-slate-400 text-center mt-1">
                  Tests Google Pay intent, QR scan, &amp; simulated NPCI verification.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-200/70 text-slate-700 font-bold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Restore SS Defaults</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-200/70 font-bold text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => handleSave()}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Save Gateway Settings</span>
            </button>
          </div>
        </div>
      </div>

      {/* Simulator Payment Gateway Modal */}
      {isTestModalOpen && (
        <PaymentGatewayModal
          isOpen={isTestModalOpen}
          onClose={() => setIsTestModalOpen(false)}
          orderId={`SIM-${Date.now().toString().slice(-5)}`}
          amount={testAmount}
          customerName="Test Customer"
          customerPhone={config.merchantPhone}
          itemCount={2}
          purposeTitle="SS Mart Gateway Simulation"
          allowCash={true}
          onPaymentSuccess={(result) => {
            alert(`Simulation Success!\nTxn ID: ${result.transactionId}\nUTR: ${result.utrNumber}\nAmount: ₹${result.amount}`);
            setIsTestModalOpen(false);
          }}
        />
      )}
    </div>
  );
};
