import React, { useState, useEffect } from 'react';
import { PushNotification, CustomerView } from '../types';
import {
  getPushNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  sendOneTimeTestNotification,
  sendSpecialOfferNotification,
  sendUpcomingPromotionNotification,
  sendNewRewardNotification
} from '../utils/prizeEngine';
import { autoRegisterPushNotification } from '../utils/pushNotificationService';
import { SSLogo } from './SSLogo';
import {
  Bell,
  X,
  Sparkles,
  Gift,
  CheckCircle2,
  ExternalLink,
  Coins,
  AlertCircle,
  Clock,
  MessageCircle,
  Globe,
  Sliders,
  Send,
  Calendar,
  Zap,
  Volume2
} from 'lucide-react';

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerPhone?: string;
  onNavigate?: (view: CustomerView) => void;
  onCountChange?: (count: number) => void;
}

export const NotificationModal: React.FC<NotificationModalProps> = ({
  isOpen,
  onClose,
  customerPhone = '',
  onNavigate,
  onCountChange
}) => {
  const [notifications, setNotifications] = useState<PushNotification[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'special_offers' | 'upcoming_promotions' | 'new_rewards'>('all');
  const [permissionState, setPermissionState] = useState<NotificationPermission>(() => {
    return typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'default';
  });

  // User Opt-in notification preferences
  const [optInSpecialOffers, setOptInSpecialOffers] = useState<boolean>(() => {
    return localStorage.getItem('ss_optin_special_offers') !== 'false';
  });
  const [optInPromotions, setOptInPromotions] = useState<boolean>(() => {
    return localStorage.getItem('ss_optin_upcoming_promotions') !== 'false';
  });
  const [optInNewRewards, setOptInNewRewards] = useState<boolean>(() => {
    return localStorage.getItem('ss_optin_new_rewards') !== 'false';
  });
  const [showPreferences, setShowPreferences] = useState(false);
  const [testSentMessage, setTestSentMessage] = useState<string | null>(null);

  const loadNotifs = () => {
    const list = getPushNotifications(customerPhone);
    setNotifications(list);
    const clean = customerPhone.replace(/[^0-9]/g, '');
    const unread = list.filter((n) => !(n.readBy || []).includes(clean)).length;
    onCountChange?.(unread);
  };

  useEffect(() => {
    if (isOpen) {
      loadNotifs();
      if (typeof window !== 'undefined' && 'Notification' in window) {
        setPermissionState(Notification.permission);
      }
    }
  }, [isOpen, customerPhone]);

  if (!isOpen) return null;

  const cleanPhone = customerPhone.replace(/[^0-9]/g, '');

  const handleMarkAllRead = () => {
    if (cleanPhone) {
      markAllNotificationsRead(cleanPhone);
      loadNotifs();
    }
  };

  const handleActionClick = (notif: PushNotification) => {
    if (cleanPhone) {
      markNotificationRead(notif.id, cleanPhone);
      loadNotifs();
    }

    if (notif.actionType === 'scratch_and_win') {
      onNavigate?.('scratch_and_win');
      onClose();
    } else if (notif.actionType === 'bill_to_points') {
      onNavigate?.('bill_to_points');
      onClose();
    } else if (notif.actionType === 'shopping') {
      onNavigate?.('shopping');
      onClose();
    } else if (notif.actionType === 'external_url' && notif.actionUrl) {
      window.open(notif.actionUrl, '_blank');
      onClose();
    }
  };

  const requestBrowserPermission = async () => {
    const res = await autoRegisterPushNotification(customerPhone);
    setPermissionState(res.permission);
    loadNotifs();
  };

  const toggleSpecialOffers = () => {
    const next = !optInSpecialOffers;
    setOptInSpecialOffers(next);
    localStorage.setItem('ss_optin_special_offers', String(next));
  };

  const togglePromotions = () => {
    const next = !optInPromotions;
    setOptInPromotions(next);
    localStorage.setItem('ss_optin_upcoming_promotions', String(next));
  };

  const toggleNewRewards = () => {
    const next = !optInNewRewards;
    setOptInNewRewards(next);
    localStorage.setItem('ss_optin_new_rewards', String(next));
  };

  // Immediate push notification simulation triggers for user testing
  const handleTriggerSpecialOffer = () => {
    sendSpecialOfferNotification();
    setTestSentMessage('🔥 Special Offer Notification Sent!');
    setTimeout(() => setTestSentMessage(null), 3000);
    loadNotifs();
  };

  const handleTriggerUpcomingPromotion = () => {
    sendUpcomingPromotionNotification();
    setTestSentMessage('⏰ Upcoming Promotion Notification Sent!');
    setTimeout(() => setTestSentMessage(null), 3000);
    loadNotifs();
  };

  const handleTriggerNewReward = () => {
    sendNewRewardNotification();
    setTestSentMessage('🎁 Newly Available Reward Notification Sent!');
    setTimeout(() => setTestSentMessage(null), 3000);
    loadNotifs();
  };

  const filteredNotifications = notifications.filter((notif) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'special_offers') {
      return notif.type === 'special_offer' || notif.type === 'offer' || notif.type === 'festival';
    }
    if (activeTab === 'upcoming_promotions') {
      return notif.type === 'upcoming_promotion' || notif.type === 'announcement';
    }
    if (activeTab === 'new_rewards') {
      return notif.type === 'new_reward' || notif.type === 'reward';
    }
    return true;
  });

  const getTypeIcon = (type: PushNotification['type']) => {
    switch (type) {
      case 'special_offer':
      case 'festival':
        return <Sparkles className="w-4 h-4 text-amber-500" />;
      case 'new_reward':
      case 'reward':
        return <Gift className="w-4 h-4 text-fuchsia-500" />;
      case 'upcoming_promotion':
        return <Calendar className="w-4 h-4 text-indigo-500" />;
      case 'offer':
        return <Coins className="w-4 h-4 text-emerald-500" />;
      case 'alert':
        return <AlertCircle className="w-4 h-4 text-rose-500" />;
      default:
        return <Bell className="w-4 h-4 text-purple-500" />;
    }
  };

  const getTypeBadge = (type: PushNotification['type']) => {
    switch (type) {
      case 'special_offer':
        return <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Special Offer</span>;
      case 'upcoming_promotion':
        return <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">Upcoming Promo</span>;
      case 'new_reward':
        return <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-fuchsia-100 text-fuchsia-800">New Reward</span>;
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-xl rounded-3xl bg-white shadow-2xl text-slate-900 border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header with SS Super Market Logo & sssmart.in */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-purple-50 via-indigo-50 to-white">
          <div className="flex items-center gap-3">
            <SSLogo size="xs" className="p-1 bg-white rounded-xl border border-slate-200 shadow-2xs" />
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-sm sm:text-base font-black text-slate-900">SS Super Market</h3>
                <a
                  href="https://sssmart.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-fuchsia-100 text-fuchsia-800 text-[10px] font-black hover:bg-fuchsia-200 transition-colors"
                >
                  <Globe className="w-3 h-3 text-fuchsia-600" />
                  <span>sssmart.in</span>
                </a>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Push Notifications &amp; Offer Center
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowPreferences(!showPreferences)}
              className={`p-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                showPreferences ? 'bg-purple-600 text-white' : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
              }`}
              title="Notification Preferences"
            >
              <Sliders className="w-4 h-4" />
              <span className="hidden sm:inline">Settings</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* WhatsApp Official Helpline Strip for Offer Updates */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-emerald-100 shrink-0" />
            <span className="text-[11px] sm:text-xs">
              WhatsApp for Offer Updates: <strong>72993 99199</strong>
            </span>
          </div>
          <a
            href="https://wa.me/917299399199?text=Hi%20SS%20Super%20Market,%20please%20send%20me%20daily%20special%20offers%20and%20promotions!"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 rounded-lg bg-white text-emerald-800 hover:bg-emerald-50 text-[10px] font-black shrink-0 transition-colors shadow-2xs flex items-center gap-1"
          >
            <span>Chat on WhatsApp</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Browser Permission Opt-in Banner */}
        {permissionState !== 'granted' && (
          <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900 animate-fadeIn">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-600 shrink-0 animate-bounce" />
              <span className="font-semibold text-[11px] sm:text-xs">
                Enable push notifications to receive Special Offers, Upcoming Promotions, &amp; Newly Available Rewards!
              </span>
            </div>
            <button
              type="button"
              onClick={requestBrowserPermission}
              className="px-3 py-1.5 rounded-xl bg-amber-500 text-white font-black text-xs hover:bg-amber-600 transition-colors shrink-0 shadow-xs cursor-pointer flex items-center justify-center gap-1"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Allow Notifications</span>
            </button>
          </div>
        )}

        {/* Opt-In Preferences Drawer */}
        {showPreferences && (
          <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs space-y-3 animate-fadeIn">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <strong className="text-slate-800 font-bold">Push Notification Opt-In Preferences:</strong>
              <span className="text-[10px] font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                Active on sssmart.in
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Special Offers Opt-In */}
              <div
                onClick={toggleSpecialOffers}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  optInSpecialOffers
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-white border-slate-200 text-slate-400'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1 font-bold text-xs">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Special Offers</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">Discounts &amp; New Year Offers</p>
                </div>
                <input
                  type="checkbox"
                  checked={optInSpecialOffers}
                  onChange={() => {}}
                  className="rounded text-amber-600"
                />
              </div>

              {/* Upcoming Promotions Opt-In */}
              <div
                onClick={togglePromotions}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  optInPromotions
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-950'
                    : 'bg-white border-slate-200 text-slate-400'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1 font-bold text-xs">
                    <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Promotions</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">Sunday Jackpot &amp; Events</p>
                </div>
                <input
                  type="checkbox"
                  checked={optInPromotions}
                  onChange={() => {}}
                  className="rounded text-indigo-600"
                />
              </div>

              {/* Newly Available Rewards Opt-In */}
              <div
                onClick={toggleNewRewards}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  optInNewRewards
                    ? 'bg-fuchsia-50 border-fuchsia-300 text-fuchsia-950'
                    : 'bg-white border-slate-200 text-slate-400'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1 font-bold text-xs">
                    <Gift className="w-3.5 h-3.5 text-fuchsia-500" />
                    <span>New Rewards</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">Gold coins &amp; Vouchers</p>
                </div>
                <input
                  type="checkbox"
                  checked={optInNewRewards}
                  onChange={() => {}}
                  className="rounded text-fuchsia-600"
                />
              </div>
            </div>

            {/* Test Notification Triggers */}
            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-600">Simulate Push Alert:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleTriggerSpecialOffer}
                  className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[10px] transition-colors cursor-pointer"
                >
                  🔥 Special Offer
                </button>
                <button
                  type="button"
                  onClick={handleTriggerUpcomingPromotion}
                  className="px-2.5 py-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-900 font-bold text-[10px] transition-colors cursor-pointer"
                >
                  ⏰ Upcoming Promo
                </button>
                <button
                  type="button"
                  onClick={handleTriggerNewReward}
                  className="px-2.5 py-1 rounded-lg bg-fuchsia-100 hover:bg-fuchsia-200 text-fuchsia-900 font-bold text-[10px] transition-colors cursor-pointer"
                >
                  🎁 New Reward
                </button>
              </div>
            </div>

            {testSentMessage && (
              <p className="text-center text-[11px] font-bold text-emerald-600 animate-fadeIn">
                {testSentMessage}
              </p>
            )}
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'all'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('special_offers')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                activeTab === 'special_offers'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              <span>🔥 Special Offers</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('upcoming_promotions')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                activeTab === 'upcoming_promotions'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              <span>⏰ Promotions</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('new_rewards')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                activeTab === 'new_rewards'
                  ? 'bg-fuchsia-600 text-white shadow-xs'
                  : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              <span>🎁 New Rewards</span>
            </button>
          </div>

          {notifications.length > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="text-[11px] font-bold text-purple-700 hover:text-purple-900 px-2 py-1 rounded-lg hover:bg-purple-100/50 transition-colors cursor-pointer shrink-0"
            >
              Mark all read
            </button>
          )}
        </div>

        {/* List of Notifications */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1 divide-y divide-slate-100">
          {filteredNotifications.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Bell className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-xs font-bold text-slate-500">No notifications in this category</p>
              <p className="text-[11px] text-slate-400">
                You will receive alerts here for special offers, promotions, and new scratch rewards.
              </p>
            </div>
          ) : (
            filteredNotifications.map((notif) => {
              const isRead = cleanPhone ? (notif.readBy || []).includes(cleanPhone) : false;
              return (
                <div
                  key={notif.id}
                  className={`pt-3 first:pt-0 pb-1 rounded-2xl p-3.5 transition-all ${
                    isRead ? 'bg-white' : 'bg-purple-50/40 border border-purple-100'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                      {getTypeIcon(notif.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                            {notif.title}
                          </h4>
                          {getTypeBadge(notif.type)}
                        </div>
                        {!isRead && (
                          <span className="w-2 h-2 rounded-full bg-purple-600 shrink-0" title="Unread" />
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed whitespace-pre-line">
                        {notif.message}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" />
                          {new Date(notif.createdAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>

                        <div className="flex items-center gap-2">
                          <a
                            href="https://wa.me/917299399199"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded-lg border border-emerald-200 transition-colors"
                            title="Chat on WhatsApp for this offer"
                          >
                            <MessageCircle className="w-3 h-3 text-emerald-600" />
                            <span>WhatsApp Updates</span>
                          </a>

                          {notif.actionType && notif.actionType !== 'none' && (
                            <button
                              type="button"
                              onClick={() => handleActionClick(notif)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-100 hover:bg-purple-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                            >
                              <span>Open</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer with SS Super Market branding, sssmart.in, WhatsApp */}
        <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2 text-[11px]">
            <span className="font-bold text-slate-700">SS Super Market</span>
            <span>•</span>
            <a href="https://sssmart.in" target="_blank" rel="noopener noreferrer" className="text-fuchsia-600 font-bold hover:underline">
              sssmart.in
            </a>
            <span>•</span>
            <span>WhatsApp: <strong className="text-emerald-700">72993 99199</strong></span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
