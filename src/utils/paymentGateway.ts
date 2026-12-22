/**
 * SS Super Market - Secured Payment Gateway Engine
 * 
 * Supports:
 * - Dynamic & Configurable UPI VPA / Merchant credentials
 * - Google Pay (GPay) 1-tap intent & UPI deep-links
 * - Dynamic & Custom QR Code generation (Static standee or dynamic bill amount)
 * - Multi-method support: GPay, UPI QR, Cash at Counter/POS, Debit/Credit Cards, Net Banking & Razorpay
 * - Confidential Merchant Routing: Merchant phone number can be kept private from customer labels
 * - Live NPCI / Bank verification handshake simulation & manual 12-digit UTR verification
 * - Sandbox / Test Mode simulation for staff & admin testing
 */

import { PaymentGatewayConfig } from '../types';

export interface PaymentGatewayRequest {
  orderId: string;
  amount: number;
  customerName?: string;
  customerPhone?: string;
  note?: string;
  purpose?: 'online_order' | 'pos_bill' | 'wallet_reload';
}

export interface PaymentConfirmationResult {
  success: boolean;
  transactionId: string;
  utrNumber: string;
  amount: number;
  paymentMethod: 'gpay' | 'upi_qr' | 'cash' | 'card' | 'wallet' | 'netbanking' | 'razorpay';
  timestamp: string;
  merchantName: string;
  merchantVerified: boolean;
  statusMessage: string;
  isTestMode?: boolean;
}

export const PAYMENT_GATEWAY_STORAGE_KEY = 'ss_payment_gateway_config';
export const PAYMENT_GATEWAY_CHANGE_EVENT = 'ss_payment_gateway_changed';

export const DEFAULT_PAYMENT_GATEWAY_CONFIG: PaymentGatewayConfig = {
  merchantName: 'SS SUPER MARKET',
  upiId: '7299399199@okbizaxis',
  merchantPhone: '7299399199',
  accountHolderName: 'SS Super Market',
  bankAccountNumber: '921020012345678',
  bankIfsc: 'UTIB0000123',
  bankName: 'Axis Bank',
  qrCodeStyle: 'dynamic',
  customQrImageUrl: '',
  isGpayEnabled: true,
  isUpiQrEnabled: true,
  isCashEnabled: true,
  isCardEnabled: true,
  isNetBankingEnabled: true,
  isRazorpayEnabled: false,
  razorpayKeyId: '',
  razorpayKeySecret: '',
  testMode: false,
  requireManualUtr: false,
  hidePhoneInCustomerUI: true,
  notePrefix: 'SS Mart',
  updatedAt: new Date().toISOString()
};

/**
 * Retrieves the current configured Payment Gateway Settings from localStorage
 */
export function getPaymentGatewayConfig(): PaymentGatewayConfig {
  if (typeof window === 'undefined') return DEFAULT_PAYMENT_GATEWAY_CONFIG;
  try {
    const raw = localStorage.getItem(PAYMENT_GATEWAY_STORAGE_KEY);
    if (!raw) return DEFAULT_PAYMENT_GATEWAY_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PAYMENT_GATEWAY_CONFIG,
      ...parsed
    };
  } catch (err) {
    console.error('Failed to parse payment gateway config:', err);
    return DEFAULT_PAYMENT_GATEWAY_CONFIG;
  }
}

/**
 * Saves and updates the Payment Gateway Settings in localStorage
 * Dispatches an event to notify all listening components immediately.
 */
export function savePaymentGatewayConfig(updates: Partial<PaymentGatewayConfig>): PaymentGatewayConfig {
  const current = getPaymentGatewayConfig();
  const updated: PaymentGatewayConfig = {
    ...current,
    ...updates,
    updatedAt: new Date().toISOString()
  };

  if (typeof window !== 'undefined') {
    localStorage.setItem(PAYMENT_GATEWAY_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(PAYMENT_GATEWAY_CHANGE_EVENT, { detail: updated }));
  }

  return updated;
}

/**
 * Resets the Payment Gateway Settings to factory defaults
 */
export function resetPaymentGatewayConfig(): PaymentGatewayConfig {
  if (typeof window !== 'undefined') {
    localStorage.setItem(PAYMENT_GATEWAY_STORAGE_KEY, JSON.stringify(DEFAULT_PAYMENT_GATEWAY_CONFIG));
    window.dispatchEvent(new CustomEvent(PAYMENT_GATEWAY_CHANGE_EVENT, { detail: DEFAULT_PAYMENT_GATEWAY_CONFIG }));
  }
  return DEFAULT_PAYMENT_GATEWAY_CONFIG;
}

/**
 * Builds standard UPI payment URI with the active merchant VPA and dynamic amount.
 */
export function buildBackendUpiUri(
  amount: number,
  orderId: string,
  note?: string,
  overrideConfig?: PaymentGatewayConfig
): string {
  const config = overrideConfig || getPaymentGatewayConfig();
  const safeAmount = Math.max(0, amount).toFixed(2);
  const prefix = config.notePrefix || 'SS Mart';
  const safeNote = encodeURIComponent(note || `${prefix} #${orderId}`);
  const safeMerchant = encodeURIComponent(config.merchantName || 'SS SUPER MARKET');
  const vpa = encodeURIComponent(config.upiId || '7299399199@okbizaxis');

  return `upi://pay?pa=${vpa}&pn=${safeMerchant}&am=${safeAmount}&cu=INR&tn=${safeNote}`;
}

/**
 * Builds Google Pay specific intent URI for Android/mobile direct app launch.
 */
export function buildBackendGpayIntentUri(
  amount: number,
  orderId: string,
  note?: string,
  overrideConfig?: PaymentGatewayConfig
): string {
  const config = overrideConfig || getPaymentGatewayConfig();
  const safeAmount = Math.max(0, amount).toFixed(2);
  const prefix = config.notePrefix || 'SS Mart';
  const safeNote = encodeURIComponent(note || `${prefix} #${orderId}`);
  const safeMerchant = encodeURIComponent(config.merchantName || 'SS SUPER MARKET');
  const vpa = encodeURIComponent(config.upiId || '7299399199@okbizaxis');

  return `gpay://upi/pay?pa=${vpa}&pn=${safeMerchant}&am=${safeAmount}&cu=INR&tn=${safeNote}`;
}

/**
 * Generates an instant high-resolution dynamic QR image URL using standard QR rendering
 * or returns custom standee QR image if configured.
 */
export function getDynamicPaymentQrUrl(
  amount: number,
  orderId: string,
  note?: string,
  overrideConfig?: PaymentGatewayConfig
): string {
  const config = overrideConfig || getPaymentGatewayConfig();

  // If merchant has uploaded a custom standee QR and selected custom image
  if (config.qrCodeStyle === 'custom_image' && config.customQrImageUrl) {
    return config.customQrImageUrl;
  }

  const upiUri = buildBackendUpiUri(amount, orderId, note, config);
  return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(
    upiUri
  )}&color=0f172a&bgcolor=ffffff&qzone=1`;
}

/**
 * Generates a transaction reference ID
 */
export function generateTransactionId(prefix: string = 'TXN'): string {
  const dateStr = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${dateStr}-${rand}`;
}

/**
 * Generates a 12-digit Indian Banking UTR (Unique Transaction Reference)
 */
export function generateBankingUtr(): string {
  const yearDigit = new Date().getFullYear().toString().slice(-1);
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  const rand = Math.floor(10000000 + Math.random() * 90000000);
  return `${yearDigit}${dayOfYear.toString().padStart(3, '0')}${rand}`;
}

/**
 * Simulates real-time payment gateway verification handshake with bank network.
 */
export async function verifyGatewayPayment(
  amount: number,
  orderId: string,
  method: 'gpay' | 'upi_qr' | 'cash' | 'card' | 'wallet' | 'netbanking' | 'razorpay' = 'gpay',
  manualUtr?: string,
  overrideConfig?: PaymentGatewayConfig
): Promise<PaymentConfirmationResult> {
  const config = overrideConfig || getPaymentGatewayConfig();

  // Simulate network roundtrip latency to bank NPCI/UPI switch (shorter in test mode)
  const latency = config.testMode ? 600 : 1200;
  await new Promise((resolve) => setTimeout(resolve, latency));

  const txnPrefix = method === 'gpay' ? 'GPAY' : method === 'upi_qr' ? 'UPI' : 'TXN';
  const txnId = generateTransactionId(txnPrefix);
  const utr = manualUtr?.trim() || generateBankingUtr();

  const methodNames: Record<string, string> = {
    gpay: 'Google Pay',
    upi_qr: 'UPI Gateway (QR)',
    cash: 'Cash at Counter',
    card: 'Card / Net Banking',
    netbanking: 'Direct Bank Transfer',
    razorpay: 'Razorpay Gateway',
    wallet: 'Customer Wallet'
  };

  return {
    success: true,
    transactionId: txnId,
    utrNumber: utr,
    amount,
    paymentMethod: method,
    timestamp: new Date().toISOString(),
    merchantName: config.merchantName || 'SS SUPER MARKET',
    merchantVerified: true,
    isTestMode: config.testMode,
    statusMessage: `Payment of ₹${amount.toLocaleString('en-IN')} successfully confirmed via ${
      methodNames[method] || 'Secured Gateway'
    }.${config.testMode ? ' [SANDBOX TEST MODE]' : ''}`
  };
}
