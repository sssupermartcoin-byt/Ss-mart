import React, { useState, useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { CustomerAccount } from '../types';
import {
  ScannedMemberProfile,
  transferSSCoins,
  sendSSCoinsToBillToWin,
  hasCustomerTransferPin,
  createCustomerTransferPin,
  verifyCustomerTransferPin,
  requestCustomerCarePinReset,
  completePinResetWithCustomerCare,
  getCurrentCustomer
} from '../utils/prizeEngine';
import { soundEffects } from '../utils/audioEffects';
import {
  X,
  Wallet,
  Trophy,
  User,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Phone,
  ArrowLeft,
  Send,
  ScanLine,
  ShieldCheck,
  Coins
} from 'lucide-react';

export type QRTransferTarget = 'wallet' | 'bill_to_win';
type ModalStep = 'select_option' | 'pin_auth' | 'forgot_pin' | 'success';

interface QRCoinTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  sender: CustomerAccount;
  scannedMember: ScannedMemberProfile | null;
  onUpdateSender: (updated: CustomerAccount) => void;
  onRescanQR?: () => void;
}

const CUSTOMER_CARE_PHONE = '7299399199';
const CUSTOMER_CARE_WA = '917299399199';

export const QRCoinTransferModal: React.FC<QRCoinTransferModalProps> = ({
  isOpen,
  onClose,
  sender,
  scannedMember,
  onUpdateSender,
  onRescanQR
}) => {
  const [step, setStep] = useState<ModalStep>('select_option');
  const [destination, setDestination] = useState<QRTransferTarget | null>(null);
  const [coinsInput, setCoinsInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // PIN states
  const [hasExistingPin, setHasExistingPin] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  // Forgot PIN / Customer Care states
  const [careCodeInput, setCareCodeInput] = useState('');
  const [newResetPin, setNewResetPin] = useState('');
  const [confirmResetPin, setConfirmResetPin] = useState('');
  const [careStatusMsg, setCareStatusMsg] = useState<string | null>(null);
  const [careError, setCareError] = useState<string | null>(null);
  const [liveSender, setLiveSender] = useState<CustomerAccount>(sender);

  // Receipt info
  const [transferReceipt, setTransferReceipt] = useState<{
    coins: number;
    destination: QRTransferTarget;
    recipientName: string;
    recipientPhone: string;
    remainingBalance: number;
    referenceId?: string;
  } | null>(null);

  const cleanSenderPhone = useMemo(
    () => (sender.whatsappNumber || '').replace(/[^0-9]/g, '').slice(-10),
    [sender.whatsappNumber]
  );

  const cleanRecipientPhone = useMemo(
    () => (scannedMember?.phone || '').replace(/[^0-9]/g, '').slice(-10),
    [scannedMember?.phone]
  );

  const isSelfScan = Boolean(
    cleanSenderPhone && cleanRecipientPhone && cleanSenderPhone === cleanRecipientPhone
  );

  const syncSenderState = () => {
    const latest = getCurrentCustomer();
    if (
      latest &&
      latest.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanSenderPhone
    ) {
      setLiveSender(latest);
      setHasExistingPin(hasCustomerTransferPin(latest.whatsappNumber));
      return latest;
    }
    setLiveSender(sender);
    setHasExistingPin(hasCustomerTransferPin(sender.whatsappNumber));
    return sender;
  };

  useEffect(() => {
    if (!isOpen) return;
    setStep('select_option');
    setDestination(null);
    setCoinsInput('');
    setNoteInput('');
    setFormError(null);
    setPinInput('');
    setConfirmPinInput('');
    setPinError(null);
    setCareCodeInput('');
    setNewResetPin('');
    setConfirmResetPin('');
    setCareStatusMsg(null);
    setCareError(null);
    setTransferReceipt(null);
    setShowPin(false);
    syncSenderState();
  }, [isOpen, scannedMember?.phone, sender.whatsappNumber]);

  useEffect(() => {
    if (!isOpen) return;
    const onWalletUpdate = () => {
      syncSenderState();
    };
    window.addEventListener('ss_wallet_updated', onWalletUpdate);
    window.addEventListener('storage', onWalletUpdate);
    return () => {
      window.removeEventListener('ss_wallet_updated', onWalletUpdate);
      window.removeEventListener('storage', onWalletUpdate);
    };
  }, [isOpen, cleanSenderPhone]);

  if (!isOpen || !scannedMember) return null;

  const senderBalance = liveSender.points || 0;
  const parsedCoins = Math.floor(Number(coinsInput) || 0);

  const handleProceedToPin = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isSelfScan) {
      setFormError('உங்கள் சொந்த QR கோடுக்கே Coin அனுப்ப முடியாது.');
      return;
    }
    if (!destination) {
      setFormError('முதலில் "Send to Wallet" அல்லது "Send to Bill to Win" தேர்ந்தெடுக்கவும்.');
      return;
    }
    if (!parsedCoins || parsedCoins <= 0) {
      setFormError('குறைந்தபட்சம் 1 SS Coin உள்ளிடவும் (Enter a valid coin count).');
      return;
    }
    if (parsedCoins > senderBalance) {
      setFormError(
        `போதுமான SS Coin இல்லை! உங்கள் இருப்பு: ${senderBalance.toLocaleString()} SS Coins.`
      );
      return;
    }

    const latest = syncSenderState();
    setHasExistingPin(hasCustomerTransferPin(latest.whatsappNumber));
    setPinInput('');
    setConfirmPinInput('');
    setPinError(null);
    setStep('pin_auth');
  };

  const executeTransfer = (verifiedSender: CustomerAccount) => {
    if (!destination) return;

    if (destination === 'wallet') {
      const res = transferSSCoins({
        senderPhone: verifiedSender.whatsappNumber,
        recipientPhone: scannedMember.phone,
        recipientName: scannedMember.name,
        amount: parsedCoins,
        note: noteInput.trim() || 'QR Scan Coin Transfer',
        channel: 'qr_scan'
      });

      if (!res.success || !res.updatedSender) {
        setPinError(res.error || 'Could not transfer SS Coins to Wallet.');
        return;
      }

      onUpdateSender(res.updatedSender);
      setLiveSender(res.updatedSender);
      setTransferReceipt({
        coins: parsedCoins,
        destination: 'wallet',
        recipientName: scannedMember.name,
        recipientPhone: scannedMember.phone,
        remainingBalance: res.updatedSender.points || 0,
        referenceId: res.transferRecord?.id
      });
    } else {
      const res = sendSSCoinsToBillToWin({
        senderPhone: verifiedSender.whatsappNumber,
        recipientPhone: scannedMember.phone,
        recipientName: scannedMember.name,
        coins: parsedCoins,
        note: noteInput.trim() || 'QR Scan Bill to Win Transfer',
        channel: 'qr_scan'
      });

      if (!res.success || !res.updatedSender) {
        setPinError(res.error || 'Could not send SS Coins to Bill to Win.');
        return;
      }

      onUpdateSender(res.updatedSender);
      setLiveSender(res.updatedSender);
      setTransferReceipt({
        coins: parsedCoins,
        destination: 'bill_to_win',
        recipientName: scannedMember.name,
        recipientPhone: scannedMember.phone,
        remainingBalance: res.updatedSender.points || 0,
        referenceId: res.transferRecord?.id || res.entry?.billNumber
      });
    }

    setStep('success');
    try {
      soundEffects.playConfettiFanfare();
    } catch {
      // ignore audio context errors
    }
    confetti({
      particleCount: 85,
      spread: 75,
      origin: { y: 0.55 }
    });
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);

    const cleanPin = pinInput.trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      setPinError('4 இலக்க PIN எண்ணை உள்ளிடவும் (Enter a 4-digit numeric PIN).');
      return;
    }

    if (!hasExistingPin) {
      // First time transfer -> Create PIN
      if (cleanPin !== confirmPinInput.trim()) {
        setPinError('இரண்டு PIN எண்களும் ஒன்றாக இருக்க வேண்டும் (PIN and Confirm PIN do not match).');
        return;
      }
      const created = createCustomerTransferPin(liveSender.whatsappNumber, cleanPin);
      if (!created.success || !created.updatedAccount) {
        setPinError(created.error || 'Failed to create Transfer PIN.');
        return;
      }
      onUpdateSender(created.updatedAccount);
      setLiveSender(created.updatedAccount);
      setHasExistingPin(true);
      executeTransfer(created.updatedAccount);
      return;
    }

    // Returning user -> Verify existing PIN
    const check = verifyCustomerTransferPin(liveSender.whatsappNumber, cleanPin);
    if (!check.success) {
      setPinError(check.error || 'Incorrect Transfer PIN.');
      return;
    }

    executeTransfer(liveSender);
  };

  const handleRequestCustomerCareHelp = () => {
    setCareError(null);
    const res = requestCustomerCarePinReset(liveSender.whatsappNumber);
    if (res.success && res.updatedAccount) {
      onUpdateSender(res.updatedAccount);
      setLiveSender(res.updatedAccount);
    }

    const msg =
      `வணக்கம் SS Super Market Customer Care!\n\n` +
      `எனது QR Coin Transfer PIN-ஐ மறந்துவிட்டேன். புதிய PIN மாற்ற உதவி தேவை.\n\n` +
      `👤 பெயர்: ${liveSender.name || 'SS Member'}\n` +
      `📱 மொபைல்: +91 ${cleanSenderPhone}\n` +
      `🆔 Member ID: SS-${cleanSenderPhone.slice(-6)}\n\n` +
      `தயவுசெய்து PIN Reset Approve / Care Verification Code வழங்கவும்.`;

    window.open(
      `https://wa.me/${CUSTOMER_CARE_WA}?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer'
    );

    setCareStatusMsg(
      'Customer Care (+91 72993 99199) க்கு PIN Reset உதவி கோரிக்கை அனுப்பப்பட்டது. Customer Care உறுதிப்படுத்திய பின் கீழே புதிய PIN அமைக்கலாம்.'
    );
  };

  const handleCompletePinReset = (e: React.FormEvent) => {
    e.preventDefault();
    setCareError(null);

    if (!/^\d{4}$/.test(newResetPin.trim())) {
      setCareError('புதிய PIN 4 இலக்க எண்ணாக இருக்க வேண்டும் (New PIN must be 4 digits).');
      return;
    }
    if (newResetPin.trim() !== confirmResetPin.trim()) {
      setCareError('இரண்டு புதிய PIN எண்களும் ஒன்றாக இருக்க வேண்டும் (PINs do not match).');
      return;
    }

    const res = completePinResetWithCustomerCare({
      phone: liveSender.whatsappNumber,
      newPin: newResetPin.trim(),
      careCode: careCodeInput.trim()
    });

    if (!res.success || !res.updatedAccount) {
      setCareError(res.error || 'Could not reset PIN.');
      return;
    }

    onUpdateSender(res.updatedAccount);
    setLiveSender(res.updatedAccount);
    setHasExistingPin(true);
    setPinInput(newResetPin.trim());
    setPinError(null);
    setCareStatusMsg(null);
    setStep('pin_auth');
  };

  const isCareApproved = liveSender.pinResetStatus === 'approved';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeIn overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="QR Profile Coin Transfer"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden my-auto text-slate-900">
        {/* Top Modal Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-950 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E6007E] text-white flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black tracking-tight truncate">
                {step === 'pin_auth'
                  ? hasExistingPin
                    ? 'Enter Transfer PIN'
                    : 'Create Transfer PIN'
                  : step === 'forgot_pin'
                    ? 'Customer Care PIN Reset'
                    : step === 'success'
                      ? 'SS Coins Sent'
                      : 'QR Coin Transfer'}
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                SS Super Market · sssmart.in
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Scanned Recipient Profile Card (Always visible on select, pin, forgot) */}
          {step !== 'success' && (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center border border-slate-300 shrink-0">
                {scannedMember.account?.profilePhoto ? (
                  <img
                    src={scannedMember.account.profilePhoto}
                    alt={scannedMember.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="w-6 h-6 text-slate-500" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-500">Scanned QR Profile</p>
                <p className="text-sm font-black text-slate-900 truncate">{scannedMember.name}</p>
                <p className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                  +91 {scannedMember.phone} · {scannedMember.memberId}
                </p>
              </div>

              {onRescanQR && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRescanQR();
                  }}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  title="Scan a different QR code"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Rescan</span>
                </button>
              )}
            </div>
          )}

          {/* STEP 1: CHOOSE 2 OPTIONS + COIN AMOUNT */}
          {step === 'select_option' && (
            <form onSubmit={handleProceedToPin} className="space-y-4">
              {isSelfScan ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-3 text-center">
                  <AlertCircle className="w-7 h-7 text-amber-600 mx-auto" />
                  <p className="text-xs font-bold leading-relaxed">
                    இது உங்கள் சொந்த QR Code (+91 {cleanSenderPhone}). மற்றொரு நபரின் QR Code-ஐ ஸ்கேன் செய்து SS Coin அனுப்பவும்.
                  </p>
                  {onRescanQR && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onRescanQR();
                      }}
                      className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ScanLine className="w-4 h-4" />
                      <span>Scan Another Person&apos;s QR</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700">
                        Select Transfer Option (2 Options)
                      </span>
                      <span className="font-mono font-bold text-[#E6007E] tabular-nums">
                        Balance: {senderBalance.toLocaleString()} SS Coins
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Option 1: Send to Wallet */}
                      <button
                        type="button"
                        id="btn-qr-option-send-wallet"
                        onClick={() => {
                          setDestination('wallet');
                          setFormError(null);
                        }}
                        className={`min-h-[104px] p-3.5 rounded-2xl border-2 text-left flex flex-col justify-between gap-2 transition-all cursor-pointer active:scale-[0.98] ${
                          destination === 'wallet'
                            ? 'bg-pink-50/70 border-[#E6007E] text-slate-900 shadow-xs'
                            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                              destination === 'wallet'
                                ? 'bg-[#E6007E] text-white'
                                : 'bg-pink-50 text-[#E6007E]'
                            }`}
                          >
                            <Wallet className="w-4 h-4" />
                          </div>
                          {destination === 'wallet' && (
                            <CheckCircle2 className="w-4 h-4 text-[#E6007E]" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-black leading-tight">
                            Send to Wallet
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">
                            Credit to their SS Coin Wallet
                          </p>
                        </div>
                      </button>

                      {/* Option 2: Coin Send to Bill to Win */}
                      <button
                        type="button"
                        id="btn-qr-option-send-bill-to-win"
                        onClick={() => {
                          setDestination('bill_to_win');
                          setFormError(null);
                        }}
                        className={`min-h-[104px] p-3.5 rounded-2xl border-2 text-left flex flex-col justify-between gap-2 transition-all cursor-pointer active:scale-[0.98] ${
                          destination === 'bill_to_win'
                            ? 'bg-emerald-50/80 border-emerald-600 text-slate-900 shadow-xs'
                            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                              destination === 'bill_to_win'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            <Trophy className="w-4 h-4" />
                          </div>
                          {destination === 'bill_to_win' && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-black leading-tight">
                            Send to Bill to Win
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">
                            Boost their Bill to Win progress
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Coin Amount Selector (shown once an option is selected, or visible for fast entry) */}
                  {destination && (
                    <div className="space-y-3 pt-1 animate-fadeIn">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="qr-transfer-coins-input"
                          className="text-xs font-bold text-slate-700 block"
                        >
                          How many SS Coins to send to {scannedMember.name}?
                        </label>
                        <div className="relative">
                          <input
                            id="qr-transfer-coins-input"
                            type="number"
                            min={1}
                            max={Math.max(1, senderBalance)}
                            value={coinsInput}
                            onChange={(e) => {
                              setCoinsInput(e.target.value);
                              setFormError(null);
                            }}
                            placeholder="Enter SS Coins (e.g. 100)"
                            className="w-full min-h-[48px] px-4 py-3 pr-24 rounded-xl border border-slate-300 focus:border-[#E6007E] bg-slate-50 text-base font-mono font-black text-slate-900 tabular-nums focus:outline-none"
                            autoFocus
                            required
                          />
                          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                            SS Coins
                          </span>
                        </div>
                      </div>

                      {/* Quick Coin Presets */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[10, 50, 100, 250, 500].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              setCoinsInput(String(preset));
                              setFormError(null);
                            }}
                            className="min-h-[36px] px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold font-mono tabular-nums cursor-pointer"
                          >
                            +{preset}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="qr-transfer-note-input"
                          className="text-xs font-bold text-slate-700 block"
                        >
                          Note (Optional)
                        </label>
                        <input
                          id="qr-transfer-note-input"
                          type="text"
                          value={noteInput}
                          onChange={(e) => setNoteInput(e.target.value)}
                          placeholder={
                            destination === 'bill_to_win'
                              ? 'e.g. Helping for Bill to Win gift'
                              : 'e.g. Gift SS Coins'
                          }
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 focus:border-[#E6007E] bg-slate-50 text-xs text-slate-900 focus:outline-none"
                        />
                      </div>

                      {parsedCoins > 0 && (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center justify-between gap-2">
                          <span>
                            {destination === 'wallet'
                              ? 'Direct Wallet Credit'
                              : 'Direct Bill to Win Credit'}
                          </span>
                          <span className="font-mono font-black text-slate-900 tabular-nums">
                            {parsedCoins.toLocaleString()} SS Coins → {scannedMember.name}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {formError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    id="btn-qr-proceed-to-pin"
                    disabled={!destination}
                    className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-[#E6007E] hover:bg-[#c8006e] text-white text-sm font-black flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Lock className="w-4 h-4" />
                    <span>
                      {destination
                        ? `Continue with PIN (${parsedCoins > 0 ? parsedCoins.toLocaleString() : '0'} SS Coins)`
                        : 'Select Send to Wallet or Bill to Win'}
                    </span>
                  </button>
                </>
              )}
            </form>
          )}

          {/* STEP 2: PIN CREATION (FIRST TIME) OR PIN VERIFICATION */}
          {step === 'pin_auth' && destination && (
            <form onSubmit={handlePinSubmit} className="space-y-4">
              {/* Transfer Summary Strip */}
              <div className="p-3.5 rounded-2xl bg-slate-900 text-white flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] text-slate-400 block">
                    {destination === 'wallet' ? 'Send to Wallet' : 'Send to Bill to Win'}
                  </span>
                  <span className="text-base font-black font-mono text-amber-300 tabular-nums">
                    {parsedCoins.toLocaleString()} SS Coins
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block">Receiver</span>
                  <span className="text-xs font-bold text-white">{scannedMember.name}</span>
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#E6007E]" />
                  <span>
                    {hasExistingPin
                      ? 'Enter Your 4-Digit Transfer PIN'
                      : 'Create 4-Digit Transfer PIN (First Time)'}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {hasExistingPin
                    ? 'பாதுகாப்பான பரிமாற்றத்திற்கு உங்கள் 4 இலக்க Transfer PIN-ஐ உள்ளிடவும்.'
                    : 'முதல் முறை Coin அனுப்புவதால் 4 இலக்க PIN உருவாக்கவும். அடுத்த முறை இதே PIN பயன்படுத்தி அனுப்பலாம்.'}
                </p>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor="qr-pin-input" className="text-xs font-bold text-slate-700 block">
                    {hasExistingPin ? 'Transfer PIN (4 digits)' : 'Create 4-Digit Transfer PIN'}
                  </label>
                  <div className="relative">
                    <input
                      id="qr-pin-input"
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      pattern="\d{4}"
                      maxLength={4}
                      value={pinInput}
                      onChange={(e) => {
                        setPinInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 4));
                        setPinError(null);
                      }}
                      placeholder="••••"
                      className="w-full min-h-[48px] px-4 py-3 pr-12 rounded-xl border border-slate-300 focus:border-[#E6007E] bg-slate-50 text-center text-xl tracking-[0.5em] font-mono font-black text-slate-900 focus:outline-none"
                      autoFocus
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                      aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {!hasExistingPin && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="qr-confirm-pin-input"
                      className="text-xs font-bold text-slate-700 block"
                    >
                      Confirm 4-Digit Transfer PIN
                    </label>
                    <input
                      id="qr-confirm-pin-input"
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      pattern="\d{4}"
                      maxLength={4}
                      value={confirmPinInput}
                      onChange={(e) => {
                        setConfirmPinInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 4));
                        setPinError(null);
                      }}
                      placeholder="••••"
                      className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 focus:border-[#E6007E] bg-slate-50 text-center text-xl tracking-[0.5em] font-mono font-black text-slate-900 focus:outline-none"
                      required
                    />
                  </div>
                )}
              </div>

              {pinError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{pinError}</span>
                </div>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setStep('select_option');
                    setPinError(null);
                  }}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  type="submit"
                  id="btn-qr-confirm-pin-send"
                  className="flex-1 min-h-[46px] py-2.5 px-4 rounded-xl bg-[#E6007E] hover:bg-[#c8006e] text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {hasExistingPin ? 'Verify PIN & Send Coins' : 'Create PIN & Send Coins'}
                  </span>
                </button>
              </div>

              {hasExistingPin && (
                <div className="pt-2 border-t border-slate-100 text-center">
                  <button
                    type="button"
                    id="btn-qr-forgot-pin"
                    onClick={() => {
                      setCareError(null);
                      setCareStatusMsg(null);
                      setStep('forgot_pin');
                    }}
                    className="min-h-[40px] px-3 py-1.5 text-xs font-bold text-[#E6007E] hover:underline cursor-pointer"
                  >
                    Forgot PIN? Ask Customer Care Help to Change PIN
                  </button>
                </div>
              )}
            </form>
          )}

          {/* STEP 3: FORGOT PIN -> CUSTOMER CARE HELP & CHANGE PIN */}
          {step === 'forgot_pin' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-slate-900">
                      Customer Care PIN Reset Help
                    </h3>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      உங்கள் Transfer PIN மறந்துவிட்டால் Customer Care (+91 72993 99199) மூலம் உதவி கேட்டு Reset Approval அல்லது 4 இலக்க Care Verification Code பெற்று புதிய PIN மாற்றலாம்.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    id="btn-care-whatsapp-reset"
                    onClick={handleRequestCustomerCareHelp}
                    className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>WhatsApp Customer Care</span>
                  </button>

                  <a
                    href={`tel:+91${CUSTOMER_CARE_PHONE}`}
                    className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-amber-300 text-slate-900 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-4 h-4 shrink-0 text-amber-700" />
                    <span>Call 72993 99199</span>
                  </a>
                </div>
              </div>

              {careStatusMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{careStatusMsg}</span>
                </div>
              )}

              {isCareApproved && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Customer Care approved your PIN reset! Enter your new PIN below.</span>
                </div>
              )}

              <form onSubmit={handleCompletePinReset} className="space-y-3 pt-1">
                {!isCareApproved && (
                  <div className="space-y-1">
                    <label
                      htmlFor="qr-care-code-input"
                      className="text-xs font-bold text-slate-700 block"
                    >
                      Customer Care Verification Code (from 72993 99199)
                    </label>
                    <input
                      id="qr-care-code-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={careCodeInput}
                      onChange={(e) => {
                        setCareCodeInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 4));
                        setCareError(null);
                      }}
                      placeholder="4-digit Care Code"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#E6007E] bg-slate-50 text-center text-base tracking-[0.35em] font-mono font-bold text-slate-900 focus:outline-none"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="qr-new-pin-input"
                      className="text-xs font-bold text-slate-700 block"
                    >
                      New 4-Digit PIN
                    </label>
                    <input
                      id="qr-new-pin-input"
                      type="password"
                      inputMode="numeric"
                      pattern="\d{4}"
                      maxLength={4}
                      value={newResetPin}
                      onChange={(e) => {
                        setNewResetPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4));
                        setCareError(null);
                      }}
                      placeholder="••••"
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-300 focus:border-[#E6007E] bg-slate-50 text-center text-lg tracking-[0.4em] font-mono font-black text-slate-900 focus:outline-none"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="qr-confirm-new-pin-input"
                      className="text-xs font-bold text-slate-700 block"
                    >
                      Confirm New PIN
                    </label>
                    <input
                      id="qr-confirm-new-pin-input"
                      type="password"
                      inputMode="numeric"
                      pattern="\d{4}"
                      maxLength={4}
                      value={confirmResetPin}
                      onChange={(e) => {
                        setConfirmResetPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4));
                        setCareError(null);
                      }}
                      placeholder="••••"
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-300 focus:border-[#E6007E] bg-slate-50 text-center text-lg tracking-[0.4em] font-mono font-black text-slate-900 focus:outline-none"
                      required
                    />
                  </div>
                </div>

                {careError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{careError}</span>
                  </div>
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCareError(null);
                      setStep('pin_auth');
                    }}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to PIN</span>
                  </button>

                  <button
                    type="submit"
                    id="btn-qr-save-reset-pin"
                    className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer"
                  >
                    Change PIN &amp; Continue
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 4: TRANSFER SUCCESS RECEIPT */}
          {step === 'success' && transferReceipt && (
            <div className="space-y-5 text-center py-2">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-bold text-emerald-700">
                  {transferReceipt.destination === 'wallet'
                    ? 'Sent to Recipient Wallet'
                    : 'Sent to Recipient Bill to Win'}
                </p>
                <h3 className="text-2xl font-black font-mono text-slate-900 tabular-nums">
                  {transferReceipt.coins.toLocaleString()} SS Coins
                </h3>
                <p className="text-xs text-slate-500">
                  Successfully transferred to {transferReceipt.recipientName} (+91{' '}
                  {transferReceipt.recipientPhone})
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Destination</span>
                  <span className="font-bold text-slate-900">
                    {transferReceipt.destination === 'wallet'
                      ? 'SS Coin Wallet'
                      : 'Bill to Win (0–4 Lakhs)'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Recipient</span>
                  <span className="font-bold text-slate-900">{transferReceipt.recipientName}</span>
                </div>
                {transferReceipt.referenceId && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Reference</span>
                    <span className="font-mono font-bold text-slate-800">
                      {transferReceipt.referenceId}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="text-slate-500">Your Remaining Balance</span>
                  <span className="font-mono font-black text-[#E6007E] tabular-nums">
                    {transferReceipt.remainingBalance.toLocaleString()} SS Coins
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setStep('select_option');
                    setCoinsInput('');
                    setNoteInput('');
                    setTransferReceipt(null);
                  }}
                  className="min-h-[46px] py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  Send Again
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[46px] py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
