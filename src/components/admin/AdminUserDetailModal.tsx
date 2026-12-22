import React, { useState, useEffect } from 'react';
import { CustomerAccount, RedeemedBill, ShopOrder, BackedUpContact, CustomerSpecialCoupon } from '../../types';
import {
  fetchUserOnlineStatus,
  fetchCustomerContactsRecord,
  generateContactsPDF,
  sendTargetedUserNotification,
  sendSpecialScratchCoupon
} from '../../utils/customerBackupService';
import {
  getRedeemedBills,
  updateCustomerProfile,
  adjustCustomerPoints,
  saveCustomerAccount,
  getCustomerAccounts,
  adminIssuePinResetHelp
} from '../../utils/prizeEngine';
import { getStoredOrders } from '../../utils/shopEngine';
import {
  X,
  Phone,
  MessageCircle,
  Bell,
  FileText,
  ShoppingBag,
  Gift,
  Coins,
  Lock,
  Eye,
  EyeOff,
  Download,
  Send,
  Plus,
  Minus,
  CheckCircle2,
  AlertCircle,
  User,
  Calendar,
  Sparkles,
  Search,
  ExternalLink,
  ShieldCheck,
  Clock,
  Printer
} from 'lucide-react';

interface AdminUserDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerAccount;
  onCustomerUpdated: (updated: CustomerAccount) => void;
}

type DetailTab =
  | 'overview'
  | 'online_and_creds'
  | 'messaging'
  | 'contacts_pdf'
  | 'orders'
  | 'scratch_cards'
  | 'wallet_points';

export const AdminUserDetailModal: React.FC<AdminUserDetailModalProps> = ({
  isOpen,
  onClose,
  customer,
  onCustomerUpdated
}) => {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');

  // Req 1: Online status
  const [onlineInfo, setOnlineInfo] = useState<{
    isOnline: boolean;
    lastActiveAt: number | null;
    lastSeenText: string;
  }>({ isOnline: false, lastActiveAt: null, lastSeenText: 'Checking...' });

  // Req 2: Push Notification form
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifStatus, setNotifStatus] = useState<string | null>(null);

  // Req 3: WhatsApp Message
  const [waMessage, setWaMessage] = useState(
    `Vanakkam ${customer.name || 'Sir/Madam'}! SS Super Market is happy to offer you exciting rewards on your next shopping visit.`
  );

  // Req 4: Contacts PDF
  const [contactsList, setContactsList] = useState<BackedUpContact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactSearch, setContactSearch] = useState('');

  // Req 5: Order details
  const [userOrders, setUserOrders] = useState<ShopOrder[]>([]);

  // Req 6: Username & Password
  const [showPassword, setShowPassword] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);
  const [newPasswordVal, setNewPasswordVal] = useState(customer.password);
  const [credStatus, setCredStatus] = useState<string | null>(null);

  // Req 7: Scratch cards
  const [userScratches, setUserScratches] = useState<RedeemedBill[]>([]);

  // Req 8 & 10: Points & Wallet adjustment
  const [pointsAdjustMode, setPointsAdjustMode] = useState<'add' | 'subtract'>('add');
  const [pointsAdjustAmount, setPointsAdjustAmount] = useState<string>('100');
  const [pointsAdjustReason, setPointsAdjustReason] = useState<string>('Store Admin Loyalty Reward');
  const [walletStatus, setWalletStatus] = useState<string | null>(null);

  // Req 9: Send Scratch Coupon
  const [couponTitle, setCouponTitle] = useState('Festive Special Scratch Card');
  const [couponDesc, setCouponDesc] = useState('Exclusive scratch reward granted by Store Admin!');
  const [couponTier, setCouponTier] = useState('TIER_300_699');
  const [couponPoints, setCouponPoints] = useState('50');
  const [couponStatus, setCouponStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    // 1. Fetch Online Status
    fetchUserOnlineStatus(customer.whatsappNumber).then(setOnlineInfo);

    // 4. Fetch Contacts
    setContactsLoading(true);
    fetchCustomerContactsRecord(customer.whatsappNumber).then((data) => {
      setContactsLoading(false);
      if (data && Array.isArray(data.contacts)) {
        setContactsList(data.contacts);
      } else if (customer.contactsBackupData?.contacts) {
        setContactsList(customer.contactsBackupData.contacts);
      }
    });

    // 5. Fetch Orders
    const allOrders = getStoredOrders();
    const filtered = allOrders.filter(
      (o) => o.customerPhone === customer.whatsappNumber || o.customerPhone.slice(-10) === customer.whatsappNumber.slice(-10)
    );
    setUserOrders(filtered);

    // 7. Fetch Scratch Cards
    const allBills = getRedeemedBills();
    const userBills = allBills.filter(
      (b) => b.customerPhone === customer.whatsappNumber || b.customerPhone?.slice(-10) === customer.whatsappNumber.slice(-10)
    );
    setUserScratches(userBills);

    setNewPasswordVal(customer.password);
  }, [isOpen, customer.whatsappNumber]);

  if (!isOpen) return null;

  // Handle Send Push Notification
  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMessage.trim()) return;

    setNotifStatus('Sending notification...');
    const res = await sendTargetedUserNotification(
      customer.whatsappNumber,
      notifTitle.trim(),
      notifMessage.trim(),
      '/account'
    );

    if (res.success) {
      setNotifStatus('✓ Push notification sent successfully to customer!');
      setNotifTitle('');
      setNotifMessage('');
      setTimeout(() => setNotifStatus(null), 4000);
    } else {
      setNotifStatus('Failed to send notification: ' + (res.error || 'Unknown error'));
    }
  };

  // Handle Send WhatsApp Message
  const handleOpenWhatsApp = () => {
    const clean = customer.whatsappNumber.replace(/[^0-9]/g, '').slice(-10);
    const url = `https://wa.me/91${clean}?text=${encodeURIComponent(waMessage)}`;
    window.open(url, '_blank');
  };

  // Handle Update Password
  const handleSavePassword = () => {
    if (!newPasswordVal.trim() || newPasswordVal.trim().length < 3) {
      setCredStatus('Password must be at least 3 characters');
      return;
    }

    const res = updateCustomerProfile(customer.whatsappNumber, { password: newPasswordVal.trim() });
    if (res.success && res.account) {
      onCustomerUpdated(res.account);
      setEditingPassword(false);
      setCredStatus('Password updated successfully!');
      setTimeout(() => setCredStatus(null), 3000);
    } else {
      setCredStatus(res.error || 'Failed to update password');
    }
  };

  // Customer Care Help: Reset or Issue Care Code for Transfer PIN
  const handleAdminPinResetHelp = (mode: 'clear_pin' | 'generate_code') => {
    const res = adminIssuePinResetHelp(customer.whatsappNumber, mode);
    if (res.success && res.updatedAccount) {
      onCustomerUpdated(res.updatedAccount);
      if (mode === 'clear_pin') {
        setCredStatus(
          'Transfer PIN cleared & reset approved! Customer can now set a new 4-digit PIN immediately.'
        );
      } else {
        setCredStatus(
          `Customer Care Reset Code (${res.careCode}) generated & approved. Share it with +91 ${customer.whatsappNumber}.`
        );
      }
      setTimeout(() => setCredStatus(null), 5000);
    } else {
      setCredStatus(res.error || 'Could not process PIN reset help.');
    }
  };

  const handleSendCareCodeWhatsApp = (code: string) => {
    const clean = customer.whatsappNumber.replace(/[^0-9]/g, '').slice(-10);
    const msg =
      `SS Super Market Customer Care (72993 99199)\n\n` +
      `Vanakkam ${customer.name || 'Sir/Madam'}! Your Transfer PIN reset request is approved.\n` +
      `Care Verification Code: ${code}\n\n` +
      `Open QR Scan -> Forgot PIN -> Enter this code to set your new 4-digit Transfer PIN.`;
    window.open(`https://wa.me/91${clean}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  // Handle Wallet Point Adjustment (Req 10)
  const handleAdjustPoints = (e: React.FormEvent) => {
    e.preventDefault();
    const pts = parseInt(pointsAdjustAmount, 10);
    if (isNaN(pts) || pts <= 0) {
      setWalletStatus('Please enter a valid positive number');
      return;
    }

    const delta = pointsAdjustMode === 'add' ? pts : -pts;
    const res = adjustCustomerPoints(
      customer.whatsappNumber,
      delta,
      pointsAdjustReason || (pointsAdjustMode === 'add' ? 'Admin Point Credit' : 'Admin Point Debit')
    );

    if (res.success && res.updatedAccount) {
      onCustomerUpdated(res.updatedAccount);
      setWalletStatus(
        `✓ Successfully ${pointsAdjustMode === 'add' ? 'added' : 'deducted'} ${pts} points! New balance: ${res.updatedAccount.points} Pts`
      );
      setTimeout(() => setWalletStatus(null), 4000);
    } else {
      setWalletStatus(res.error || 'Failed to adjust points');
    }
  };

  // Handle Send Special Scratch Coupon (Req 9)
  const handleSendCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponStatus('Sending scratch coupon...');

    const res = await sendSpecialScratchCoupon(customer.whatsappNumber, {
      title: couponTitle,
      description: couponDesc,
      prizeTier: couponTier,
      pointsReward: Number(couponPoints) || 0,
      expiryDays: 7,
      note: 'Admin Custom Reward'
    });

    if (res.success && res.coupon) {
      setCouponStatus('✓ Scratch coupon granted to user successfully!');
      // Update local state customer
      const accounts = getCustomerAccounts();
      const updated = accounts.find((a) => a.whatsappNumber === customer.whatsappNumber);
      if (updated) {
        onCustomerUpdated(updated);
      }
      setTimeout(() => setCouponStatus(null), 4000);
    } else {
      setCouponStatus('Failed: ' + (res.error || 'Could not send coupon'));
    }
  };

  // Download Contacts PDF (Req 4)
  const handleDownloadContactsPDF = () => {
    if (contactsList.length === 0) {
      alert('No backed up contacts available for this customer.');
      return;
    }
    generateContactsPDF(customer.name || 'Customer', customer.whatsappNumber, contactsList);
  };

  const filteredContacts = contactsList.filter(
    (c) =>
      c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
      c.tel.toLowerCase().includes(contactSearch.toLowerCase())
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200 my-auto flex flex-col max-h-[92vh] animate-scaleUp text-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Card */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-950 text-white p-4 sm:p-6 border-b border-white/10 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-pink-500 to-indigo-500 text-white flex items-center justify-center font-black text-xl border-2 border-white/20 shadow-lg shrink-0">
                {customer.name ? customer.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-black">{customer.name || 'Valued Customer'}</h2>
                  {/* Req 1: Live Online Badge */}
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      onlineInfo.isOnline
                        ? 'bg-emerald-500 text-white animate-pulse'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${onlineInfo.isOnline ? 'bg-white' : 'bg-slate-400'}`}
                    />
                    <span>{onlineInfo.isOnline ? '🟢 Online Now (ஆப்பில் உள்ளார்)' : '⚪ Offline'}</span>
                  </span>
                </div>

                <div className="flex items-center gap-2 sm:gap-4 text-xs text-slate-300 mt-1 flex-wrap font-mono">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-pink-400" />
                    <strong>+91 {customer.whatsappNumber}</strong>
                  </span>
                  <span>•</span>
                  <span className="text-amber-300 font-bold">
                    🪙 {customer.points.toLocaleString()} Points
                  </span>
                  <span>•</span>
                  <span>
                    📇 {contactsList.length > 0 ? `${contactsList.length} Contacts Backed Up` : 'No Contacts Backed Up'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Sub-Navigation for all 10 Features */}
          <div className="flex items-center gap-1.5 mt-4 overflow-x-auto pb-1 pt-1 scrollbar-none text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              📊 Overview (சுருக்கம்)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('online_and_creds')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'online_and_creds'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              🔑 Online &amp; Password (1 &amp; 6)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('messaging')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'messaging'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              💬 Push &amp; WhatsApp (2 &amp; 3)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('contacts_pdf')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'contacts_pdf'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              📇 Contacts PDF (4)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              🛍️ Orders (5) ({userOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('scratch_cards')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'scratch_cards'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              🎁 Scratch &amp; Coupons (7 &amp; 9)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('wallet_points')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'wallet_points'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              🪙 Points Add/Less (8 &amp; 10)
            </button>
          </div>
        </div>

        {/* Tab Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4 Feature Stat Boxes */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400">1. App Status</span>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${onlineInfo.isOnline ? 'bg-emerald-500' : 'bg-slate-400'}`}
                    />
                    <strong className="text-xs font-black">
                      {onlineInfo.isOnline ? 'Online Now' : 'Offline'}
                    </strong>
                  </div>
                  <span className="text-[10px] text-slate-500 block mt-0.5">{onlineInfo.lastSeenText}</span>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400">4. Backed Contacts</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <strong className="text-sm font-black text-indigo-900">{contactsList.length}</strong>
                    <span className="text-xs text-slate-500">Numbers</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('contacts_pdf')}
                    className="text-[10px] text-pink-600 font-bold hover:underline block mt-0.5 cursor-pointer"
                  >
                    View &amp; Download PDF →
                  </button>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400">5. Grocery Orders</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <strong className="text-sm font-black text-emerald-800">{userOrders.length}</strong>
                    <span className="text-xs text-slate-500">Orders placed</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-[10px] text-emerald-600 font-bold hover:underline block mt-0.5 cursor-pointer"
                  >
                    View Order Details →
                  </button>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400">8. Wallet Points</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <strong className="text-sm font-black text-amber-900 font-mono">
                      {customer.points.toLocaleString()}
                    </strong>
                    <span className="text-xs text-slate-500">Coins</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('wallet_points')}
                    className="text-[10px] text-amber-700 font-bold hover:underline block mt-0.5 cursor-pointer"
                  >
                    Add / Deduct Points →
                  </button>
                </div>
              </div>

              {/* 10 Items Quick Action Grid */}
              <div className="space-y-3">
                <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider">
                  All 10 Customer Administration Actions (அனைத்து 10 அம்சங்கள்)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* 1 */}
                  <div
                    onClick={() => setActiveTab('online_and_creds')}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-all flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm">
                        1
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">1. Avanga App la Irukangala (Online)</h4>
                        <p className="text-[11px] text-slate-500">Live active in app status: {onlineInfo.isOnline ? '🟢 Online Now' : '⚪ Offline'}</p>
                      </div>
                    </div>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition-colors">→</span>
                  </div>

                  {/* 2 */}
                  <div
                    onClick={() => setActiveTab('messaging')}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-all flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-fuchsia-100 text-fuchsia-700 flex items-center justify-center font-bold text-sm">
                        2
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">2. Notification Send</h4>
                        <p className="text-[11px] text-slate-500">Send direct push alert to customer phone</p>
                      </div>
                    </div>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition-colors">→</span>
                  </div>

                  {/* 3 */}
                  <div
                    onClick={() => setActiveTab('messaging')}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-all flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm">
                        3
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">3. WhatsApp Message Send</h4>
                        <p className="text-[11px] text-slate-500">Chat with customer on WhatsApp directly</p>
                      </div>
                    </div>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition-colors">→</span>
                  </div>

                  {/* 4 */}
                  <div
                    onClick={() => setActiveTab('contacts_pdf')}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-all flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
                        4
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">4. Contact PDF</h4>
                        <p className="text-[11px] text-slate-500">Download customer backed-up contacts as PDF</p>
                      </div>
                    </div>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition-colors">→</span>
                  </div>

                  {/* 5 */}
                  <div
                    onClick={() => setActiveTab('orders')}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-all flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-sm">
                        5
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">5. Avanga Order Details</h4>
                        <p className="text-[11px] text-slate-500">View customer grocery shopping orders</p>
                      </div>
                    </div>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition-colors">→</span>
                  </div>

                  {/* 6 */}
                  <div
                    onClick={() => setActiveTab('online_and_creds')}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-all flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-sm">
                        6
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">6. App Username &amp; Password</h4>
                        <p className="text-[11px] text-slate-500">View &amp; reset customer app credentials</p>
                      </div>
                    </div>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition-colors">→</span>
                  </div>

                  {/* 7 */}
                  <div
                    onClick={() => setActiveTab('scratch_cards')}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-all flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center font-bold text-sm">
                        7
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">7. Scratch Card Details</h4>
                        <p className="text-[11px] text-slate-500">Prizes won, redeemed bills, counter status</p>
                      </div>
                    </div>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition-colors">→</span>
                  </div>

                  {/* 8 */}
                  <div
                    onClick={() => setActiveTab('wallet_points')}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-all flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-yellow-100 text-yellow-700 flex items-center justify-center font-bold text-sm">
                        8
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">8. Earn Point Details</h4>
                        <p className="text-[11px] text-slate-500">Wallet coins, earning history &amp; conversions</p>
                      </div>
                    </div>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition-colors">→</span>
                  </div>

                  {/* 9 */}
                  <div
                    onClick={() => setActiveTab('scratch_cards')}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-all flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-sm">
                        9
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">9. Scratch Coupon Send Option</h4>
                        <p className="text-[11px] text-slate-500">Gift special scratch cards directly to user</p>
                      </div>
                    </div>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition-colors">→</span>
                  </div>

                  {/* 10 */}
                  <div
                    onClick={() => setActiveTab('wallet_points')}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-all flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-sm">
                        10
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">10. Wallet Point Add or Less Options</h4>
                        <p className="text-[11px] text-slate-500">Credit (+) or Debit (-) points with notes</p>
                      </div>
                    </div>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition-colors">→</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1 & 6: ONLINE STATUS & CREDENTIALS */}
          {activeTab === 'online_and_creds' && (
            <div className="space-y-6">
              {/* Feature 1: Online Status */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base">🟢</span>
                    <h4 className="text-sm font-black text-slate-900">
                      1. Avanga App la Irukangala? (Live Active Status)
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => fetchUserOnlineStatus(customer.whatsappNumber).then(setOnlineInfo)}
                    className="text-xs text-indigo-600 font-bold hover:underline cursor-pointer"
                  >
                    Refresh Status ↻
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-3 h-3 rounded-full ${onlineInfo.isOnline ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'}`}
                      />
                      <span className="font-black text-sm text-slate-900">
                        {onlineInfo.isOnline
                          ? 'Customer is CURRENTLY ONLINE in the app (ஆப்பில் உள்ளார்)!'
                          : 'Customer is CURRENTLY OFFLINE (ஆப்பில் இல்லை)'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Last Active: <strong>{onlineInfo.lastSeenText}</strong>
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                      onlineInfo.isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {onlineInfo.isOnline ? 'ACTIVE' : 'AWAY'}
                  </span>
                </div>
              </div>

              {/* Feature 6: Username and Password Details */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-purple-600" />
                  <h4 className="text-sm font-black text-slate-900">
                    6. App Username &amp; Password Details
                  </h4>
                </div>

                {credStatus && (
                  <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-bold">
                    {credStatus}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      App Username (WhatsApp Mobile)
                    </span>
                    <span className="text-base font-black text-slate-900 font-mono mt-0.5 block">
                      {customer.whatsappNumber}
                    </span>
                    <span className="text-[11px] text-slate-500">10-Digit Mobile Identifier</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Customer Password (கடவுச்சொல்)
                    </span>
                    {editingPassword ? (
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={newPasswordVal}
                          onChange={(e) => setNewPasswordVal(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-indigo-300 text-sm font-mono font-bold flex-1 focus:ring-2 focus:ring-indigo-400 outline-none"
                          placeholder="New password"
                        />
                        <button
                          type="button"
                          onClick={handleSavePassword}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPassword(false)}
                          className="px-2 py-1.5 text-xs text-slate-400 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="text-base font-black text-indigo-950 font-mono">
                          {showPassword ? customer.password : '••••••••'}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="p-1 rounded-md text-slate-400 hover:text-slate-700 cursor-pointer"
                            title="Show/Hide Password"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPassword(true)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional Profile Info */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Customer Full Name:</span>
                    <strong className="text-slate-900">{customer.name || 'Not provided'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Account Created:</span>
                    <span className="font-mono text-slate-700">
                      {customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Delivery Address:</span>
                    <span className="text-slate-700 max-w-xs text-right">
                      {customer.address ? `${customer.address}, ${customer.area || ''} - ${customer.pincode || ''}` : 'Not provided'}
                    </span>
                  </div>
                </div>

                {/* Customer Care Transfer PIN Reset Help */}
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h5 className="text-xs font-black text-slate-900">
                        QR Coin Transfer PIN &amp; Customer Care Reset
                      </h5>
                      <p className="text-[11px] text-slate-600">
                        Status:{' '}
                        <strong>
                          {customer.transferPin ? 'PIN Set (••••)' : 'Not Set Yet (First-time prompt)'}
                        </strong>
                        {customer.pinResetStatus === 'pending' && ' · Reset Requested by Customer'}
                        {customer.pinResetStatus === 'approved' && ' · Reset Approved by Care'}
                      </p>
                    </div>
                    {customer.pinResetCareCode && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-black text-amber-900 bg-white px-2.5 py-1 rounded-lg border border-amber-300">
                          Care Code: {customer.pinResetCareCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSendCareCodeWhatsApp(customer.pinResetCareCode!)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Send on WhatsApp</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAdminPinResetHelp('clear_pin')}
                      className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      Approve &amp; Clear Forgotten PIN
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdminPinResetHelp('generate_code')}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold cursor-pointer"
                    >
                      Generate 4-Digit Care Reset Code
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2 & 3: MESSAGING (NOTIFICATION & WHATSAPP) */}
          {activeTab === 'messaging' && (
            <div className="space-y-6">
              {/* Feature 2: Send Push Notification */}
              <div className="p-4 rounded-2xl bg-fuchsia-50/70 border border-fuchsia-200 space-y-3">
                <div className="flex items-center gap-2 text-fuchsia-950">
                  <Bell className="w-4 h-4 text-fuchsia-600" />
                  <h4 className="text-sm font-black">
                    2. Notification Send (Push Alert to Customer Device)
                  </h4>
                </div>

                {notifStatus && (
                  <div className="p-3 rounded-xl bg-white border border-fuchsia-300 text-fuchsia-900 text-xs font-bold">
                    {notifStatus}
                  </div>
                )}

                <form onSubmit={handleSendNotification} className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Notification Title
                    </label>
                    <input
                      type="text"
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      placeholder="e.g. Special Offer Just For You, Priya!"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-fuchsia-400 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Message Content
                    </label>
                    <textarea
                      rows={3}
                      value={notifMessage}
                      onChange={(e) => setNotifMessage(e.target.value)}
                      placeholder="e.g. Your loyalty account has unlocked 100 extra coins today. Tap to shop and save!"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-fuchsia-400 outline-none"
                    />
                  </div>

                  {/* Preset Templates */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-slate-500 font-bold">Quick Templates:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifTitle('🎆 New Year Special Scratch Card Ready!');
                        setNotifMessage('Vanakkam! A fresh New Year celebration scratch card has been unlocked for your SS Super Market bill.');
                      }}
                      className="px-2 py-0.5 rounded-lg bg-white border border-fuchsia-200 text-[10px] text-fuchsia-800 hover:bg-fuchsia-100 cursor-pointer"
                    >
                      Scratch Card Alert
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifTitle('🪙 +100 Loyalty Points Credited!');
                        setNotifMessage('Store Admin has gifted 100 bonus coins to your wallet. Use them for your next grocery purchase.');
                      }}
                      className="px-2 py-0.5 rounded-lg bg-white border border-fuchsia-200 text-[10px] text-fuchsia-800 hover:bg-fuchsia-100 cursor-pointer"
                    >
                      Bonus Points Alert
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Push Notification to User</span>
                  </button>
                </form>
              </div>

              {/* Feature 3: Send WhatsApp Message */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                <div className="flex items-center gap-2 text-emerald-950">
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <h4 className="text-sm font-black">
                    3. WhatsApp Message Send
                  </h4>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Pre-filled Message for +91 {customer.whatsappNumber}
                    </label>
                    <textarea
                      rows={3}
                      value={waMessage}
                      onChange={(e) => setWaMessage(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-400 outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenWhatsApp}
                    className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Open WhatsApp Chat (+91 {customer.whatsappNumber})</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CONTACT PDF */}
          {activeTab === 'contacts_pdf' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-indigo-950 font-black text-sm">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    <span>4. Contact PDF (வாடிக்கையாளர் தொடர்புகள் PDF)</span>
                  </div>
                  <p className="text-xs text-indigo-800 mt-0.5">
                    Total Backed Up Contacts: <strong>{contactsList.length} Numbers</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={contactsList.length === 0}
                    onClick={handleDownloadContactsPDF}
                    className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Contacts PDF</span>
                  </button>
                </div>
              </div>

              {/* Contacts Table */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="p-3 border-b border-slate-100 flex items-center justify-between gap-2">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search contact name or number..."
                      value={contactSearch}
                      onChange={(e) => setContactSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-400 outline-none"
                    />
                  </div>
                  <span className="text-xs text-slate-500 font-mono">
                    Showing {filteredContacts.length} of {contactsList.length}
                  </span>
                </div>

                {contactsList.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    {contactsLoading ? (
                      <p>Loading backed up contacts...</p>
                    ) : (
                      <>
                        <p className="text-sm font-bold text-slate-600">No Contacts Backed Up Yet</p>
                        <p className="mt-1 text-slate-400">
                          The customer has not yet tapped &quot;Backup Contacts&quot; on their mobile screen.
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 font-bold sticky top-0 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3 w-12">#</th>
                          <th className="py-2.5 px-3">Contact Name</th>
                          <th className="py-2.5 px-3 font-mono">Phone Number</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredContacts.map((c, i) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="py-2 px-3 text-slate-400">{i + 1}</td>
                            <td className="py-2 px-3 font-bold text-slate-800">{c.name}</td>
                            <td className="py-2 px-3 font-mono text-slate-600">{c.tel}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-emerald-600" />
                  <span>5. Avanga Order Details ({userOrders.length} Orders)</span>
                </h4>
              </div>

              {userOrders.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                  <p className="text-sm font-bold text-slate-700">No Grocery Orders Found</p>
                  <p className="mt-1">This customer has not placed any online grocery delivery orders yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {userOrders.map((ord) => (
                    <div key={ord.id} className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-black text-slate-900">{ord.id}</span>
                        <span className="px-2 py-0.5 rounded-full font-bold uppercase text-[10px] bg-emerald-100 text-emerald-800">
                          {ord.orderStatus}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">
                        Date: {new Date(ord.createdAt).toLocaleString()} • Total Amount: <strong>₹{ord.totalAmount}</strong>
                      </div>
                      <div className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl">
                        Address: {ord.address.street}, {ord.address.area} ({ord.address.landmark || ''})
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 7 & 9: SCRATCH CARDS & SEND COUPON */}
          {activeTab === 'scratch_cards' && (
            <div className="space-y-6">
              {/* Feature 7: Scratch Card History */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Gift className="w-4 h-4 text-pink-600" />
                    <span>7. Avangaa Scratch Card Details ({userScratches.length})</span>
                  </h4>
                </div>

                {userScratches.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                    No scratch cards redeemed by this user yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {userScratches.map((s, i) => (
                      <div key={i} className="p-3.5 rounded-xl border border-slate-200 bg-white text-xs space-y-1">
                        <div className="flex justify-between font-mono font-bold text-slate-800">
                          <span>Bill #{s.billNumber}</span>
                          <span className="text-pink-600">₹{s.billAmount}</span>
                        </div>
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>🎁</span>
                          <span>{s.prize.name}</span>
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>{new Date(s.redeemedAt).toLocaleDateString()}</span>
                          <span className={s.claimed ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                            {s.claimed ? '✓ Gift Handed Over' : '⚠ Pending Claim'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Feature 9: Send Scratch Coupon Option */}
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-3">
                <div className="flex items-center gap-2 text-rose-950">
                  <Sparkles className="w-4 h-4 text-rose-600" />
                  <h4 className="text-sm font-black">
                    9. Avangaluku Scratch Coupon Send Panurah Option
                  </h4>
                </div>

                {couponStatus && (
                  <div className="p-3 rounded-xl bg-white border border-rose-300 text-rose-900 text-xs font-bold">
                    {couponStatus}
                  </div>
                )}

                <form onSubmit={handleSendCoupon} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Coupon Title</label>
                      <input
                        type="text"
                        value={couponTitle}
                        onChange={(e) => setCouponTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-rose-400 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Prize Tier</label>
                      <select
                        value={couponTier}
                        onChange={(e) => setCouponTier(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-rose-400 outline-none bg-white"
                      >
                        <option value="TIER_99_149">Tier 1: ₹99 - ₹149 (5 Pts / BLNT)</option>
                        <option value="TIER_150_299">Tier 2: ₹150 - ₹299 (5 Pts / Medimix)</option>
                        <option value="TIER_300_699">Tier 3: ₹300 - ₹699 (Medimix 16p / Garlic Paste)</option>
                        <option value="TIER_700_999">Tier 4: ₹700 - ₹999 (50ml Ghee / Koyas 5p)</option>
                        <option value="TIER_1000_1499">Tier 5: ₹1000 - ₹1499 (Sambrani 10p / 50g Ghee / Campa 500ml)</option>
                        <option value="TIER_1500_1999">Tier 6: ₹1500 - ₹1999 (100g Ghee / Aachi Jamun / Campa 2.5L)</option>
                        <option value="TIER_2000_PLUS">Tier 7: ₹2000+ Super Tier</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Reward Description / Note</label>
                    <input
                      type="text"
                      value={couponDesc}
                      onChange={(e) => setCouponDesc(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-rose-400 outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>Send Scratch Coupon to Customer Wallet</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 8 & 10: EARN POINTS & WALLET ADJUSTMENT */}
          {activeTab === 'wallet_points' && (
            <div className="space-y-6">
              {/* Feature 8: Earn Point Details */}
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-amber-950 font-black text-sm">
                    <Coins className="w-4 h-4 text-amber-600" />
                    <span>8. Earn Point Details (வாலட் லாயல்டி புள்ளிகள்)</span>
                  </div>
                  <span className="text-xs text-amber-800 font-bold">1000 Points = ₹100</span>
                </div>

                <div className="p-4 rounded-xl bg-white border border-amber-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Total Coins Balance</span>
                    <h3 className="text-2xl font-black text-amber-900 font-mono mt-0.5">
                      {customer.points.toLocaleString()} Points
                    </h3>
                    <p className="text-xs text-slate-500">
                      Cash Value Equivalent: <strong>₹{((customer.points / 1000) * 100).toFixed(2)}</strong>
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl font-black">
                    🪙
                  </div>
                </div>
              </div>

              {/* Feature 10: Wallet Point Add or Less Options */}
              <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 space-y-3">
                <div className="flex items-center gap-2 text-teal-950 font-black text-sm">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <span>10. Wallet Point Add or Less Options (புள்ளிகள் கூட்டல்/கழித்தல்)</span>
                </div>

                {walletStatus && (
                  <div className="p-3 rounded-xl bg-white border border-teal-300 text-teal-900 text-xs font-bold">
                    {walletStatus}
                  </div>
                )}

                <form onSubmit={handleAdjustPoints} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPointsAdjustMode('add')}
                      className={`flex-1 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        pointsAdjustMode === 'add'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white text-slate-700 border border-slate-200'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Points (+) புள்ளிகள் கூட்டுக</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPointsAdjustMode('subtract')}
                      className={`flex-1 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        pointsAdjustMode === 'subtract'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-white text-slate-700 border border-slate-200'
                      }`}
                    >
                      <Minus className="w-4 h-4" />
                      <span>Deduct Points (-) புள்ளிகள் கழிக்க</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Points Amount</label>
                      <input
                        type="number"
                        min="1"
                        value={pointsAdjustAmount}
                        onChange={(e) => setPointsAdjustAmount(e.target.value)}
                        placeholder="e.g. 100, 500, 1000"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-400 outline-none font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Reason / Note</label>
                      <input
                        type="text"
                        value={pointsAdjustReason}
                        onChange={(e) => setPointsAdjustReason(e.target.value)}
                        placeholder="e.g. Festival bonus / Counter cash swap"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-400 outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className={`w-full py-2.5 px-4 rounded-xl text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all ${
                      pointsAdjustMode === 'add'
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-rose-600 hover:bg-rose-700'
                    }`}
                  >
                    <span>
                      {pointsAdjustMode === 'add' ? 'Confirm Add Points to Wallet' : 'Confirm Deduct Points from Wallet'}
                    </span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
