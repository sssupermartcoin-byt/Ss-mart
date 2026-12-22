import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { AppStep, Prize, RedeemedBill, CustomerAccount, AdminUser, CartItem } from './types';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { StepProgressBar } from './components/StepProgressBar';
import { BillEntryStep } from './components/BillEntryStep';
import { BillAmountStep } from './components/BillAmountStep';
import { LowAmountNotice } from './components/LowAmountNotice';
import { ScratchCard } from './components/ScratchCard';
import { PrizeResultScreen } from './components/PrizeResultScreen';
import { HistoryModal } from './components/HistoryModal';
import { MemberSpecialBento } from './components/MemberSpecialBento';
import { AdminAuthModal } from './components/AdminAuthModal';
import { CustomerAuthPage } from './components/CustomerAuthPage';
import { CustomerAccountPage } from './components/CustomerAccountPage';
import { SplashScreen } from './components/SplashScreen';
import { InAppPushBanner } from './components/InAppPushBanner';
import { CartDrawer } from './components/shopping/CartDrawer';
import { NotificationModal } from './components/NotificationModal';
import { CustomerUnifiedProfileModal } from './components/CustomerUnifiedProfileModal';
import { MandatoryPushNotificationGate } from './components/MandatoryPushNotificationGate';
import { InstallAppPromptModal } from './components/InstallAppPromptModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { isSundayScratchActive } from './components/SundayMegaScratchTimer';
import { DailyLimitModal } from './components/DailyLimitModal';
import { DiwaliMegaScratchPage } from './components/DiwaliMegaScratchPage';

// Code split heavy AdminPanel so customer storefront loads instantly
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);
import {
  getRandomPrizeForAmount,
  getRedeemedBills,
  saveRedeemedBill,
  isBillAlreadyRedeemed,
  saveWhatsAppSubscriber,
  getCurrentCustomer,
  setCurrentCustomer,
  clearCurrentCustomer,
  loadPointsToWallet,
  getCustomerScratchCount,
  incrementCustomerScratchCount,
  getPushNotifications,
  subscribeCustomerToPushNotifications,
  verifyScratchAttemptAllowed,
  recordScratchAttempt,
  isAdminMasterPhone
} from './utils/prizeEngine';
import { autoRegisterPushNotification } from './utils/pushNotificationService';
import {
  getStoredCart,
  saveStoredCart,
  clearStoredCart
} from './utils/shopEngine';
import {
  getCurrentAdminUser,
  setCurrentAdminUser,
  clearCurrentAdminUser,
  MASTER_SUPER_ADMIN
} from './utils/adminUsers';
import { startCustomerHeartbeat, stopCustomerHeartbeat } from './utils/customerBackupService';
import { initDailyBillConfigSync } from './utils/dailyBillConfig';
import { ShoppingView, ShoppingTabType } from './components/shopping/ShoppingView';
import { Gift, MessageCircle, ChevronDown, ChevronUp, ArrowLeft } from 'lucide-react';
import { soundEffects } from './utils/audioEffects';

const defaultGuestCustomer: CustomerAccount = {
  whatsappNumber: 'Guest',
  password: '',
  name: 'Valued Customer',
  points: 0,
  createdAt: new Date().toISOString(),
  lastLoginAt: new Date().toISOString(),
  status: 'active'
};

export default function App() {
  const [currentCustomer, setCurrentCustomerState] = useState<CustomerAccount | null>(null);
  const [isCustomerInScratchMode, setIsCustomerInScratchMode] = useState<boolean>(false);
  const [isOnlineShoppingOpen, setIsOnlineShoppingOpen] = useState<boolean>(false);
  const [isCustomerAuthModalOpen, setIsCustomerAuthModalOpen] = useState<boolean>(false);
  const [shoppingInitialTab, setShoppingInitialTab] = useState<ShoppingTabType>('home');
  const [showExitConfirmModal, setShowExitConfirmModal] = useState<boolean>(false);
  const [step, setStep] = useState<AppStep>('bill_number');
  const [whatsappNumber, setWhatsappNumber] = useState<string>('');
  const [billNumber, setBillNumber] = useState<string>('');
  const [billAmount, setBillAmount] = useState<string>('');
  const [activePrize, setActivePrize] = useState<Prize | null>(null);
  const [activeRedeemed, setActiveRedeemed] = useState<RedeemedBill | null>(null);
  const [redeemedList, setRedeemedList] = useState<RedeemedBill[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showWhatsAppSpecial, setShowWhatsAppSpecial] = useState(false);
  const [isAdminView, setIsAdminView] = useState(false);
  const [isAdminAuthOpen, setIsAdminAuthOpen] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => !!getCurrentAdminUser());
  const [currentAdminUser, setCurrentAdminUserState] = useState<AdminUser | null>(() => getCurrentAdminUser());
  // App opens instantly with zero artificial splash delay or loading bar
  const [showSplash, setShowSplash] = useState<boolean>(false);
  const [dailyLimitNotice, setDailyLimitNotice] = useState<{
    isOpen: boolean;
    message?: string;
    tamilMessage?: string;
    attemptsToday?: number;
    maxDailyAttempts?: number;
  }>({ isOpen: false });
  const [isInstallPromptVisible, setIsInstallPromptVisible] = useState(false);

  // Cart, Noticed, Profile modals
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    getStoredCart(currentCustomer?.whatsappNumber)
  );

  // Sync cart with customer changes (push notification approval now happens strictly AFTER login inside MandatoryPushNotificationGate)
  useEffect(() => {
    if (currentCustomer?.whatsappNumber) {
      setCartItems(getStoredCart(currentCustomer.whatsappNumber));
    } else {
      setCartItems(getStoredCart(''));
    }
  }, [currentCustomer?.whatsappNumber, currentCustomer?.name]);

  // Active heartbeat for live online indicator ("Avanga app la irukangala")
  useEffect(() => {
    if (currentCustomer?.whatsappNumber && currentCustomer.whatsappNumber !== 'Guest') {
      startCustomerHeartbeat(currentCustomer.whatsappNumber, currentCustomer.name);
    } else {
      stopCustomerHeartbeat();
    }
    return () => {
      stopCustomerHeartbeat();
    };
  }, [currentCustomer?.whatsappNumber, currentCustomer?.name]);

  // Sync customer state when Google Review is completed
  useEffect(() => {
    const handleReviewCompleted = () => {
      const updated = getCurrentCustomer();
      if (updated) {
        setCurrentCustomerState(updated);
      }
    };
    window.addEventListener('ss_customer_review_completed', handleReviewCompleted);
    return () => {
      window.removeEventListener('ss_customer_review_completed', handleReviewCompleted);
    };
  }, []);

  // Sync Admin's Daily Starting Bill Number in real time across all devices (1 doc listener)
  useEffect(() => {
    return initDailyBillConfigSync();
  }, []);

  const cartCount = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.quantity, 0),
    [cartItems]
  );

  const unreadNotifCount = useMemo(() => {
    if (!currentCustomer?.whatsappNumber) return 0;
    const clean = currentCustomer.whatsappNumber.replace(/[^0-9]/g, '');
    const notifs = getPushNotifications(clean);
    return notifs.filter((n) => !(n.readBy || []).includes(clean)).length;
  }, [currentCustomer?.whatsappNumber]);

  const handleUpdateCartQuantity = (productId: string, variantId: string, quantity: number) => {
    const phone = currentCustomer?.whatsappNumber;
    setCartItems((prev) => {
      let updated: CartItem[];
      if (quantity <= 0) {
        updated = prev.filter((i) => !(i.product.id === productId && i.variant.id === variantId));
      } else {
        updated = prev.map((i) =>
          i.product.id === productId && i.variant.id === variantId
            ? { ...i, quantity }
            : i
        );
      }
      saveStoredCart(updated, phone);
      return updated;
    });
  };

  const handleClearCart = () => {
    const phone = currentCustomer?.whatsappNumber;
    clearStoredCart(phone);
    setCartItems([]);
  };

  // Play signature welcoming sound when app opens ("App open anathum namakunu oru sound varanum")
  useEffect(() => {
    let played = false;
    const playWelcome = () => {
      if (played) return;
      played = true;
      try {
        soundEffects.playWelcomeSound();
      } catch {}
      window.removeEventListener('click', playWelcome);
      window.removeEventListener('touchstart', playWelcome);
    };

    const timer = setTimeout(() => {
      playWelcome();
    }, 300);

    window.addEventListener('click', playWelcome, { once: true });
    window.addEventListener('touchstart', playWelcome, { once: true });

    return () => {
      clearTimeout(timer);
      window.removeEventListener('click', playWelcome);
      window.removeEventListener('touchstart', playWelcome);
    };
  }, []);

  // Load redeemed bills on mount
  useEffect(() => {
    refreshRedeemedList();
  }, []);

  // Check and fire offer reminder notification for opted-in users when new offers are available
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const isOptedIn = localStorage.getItem('ss_offer_reminder_opted_in') === 'true';
    if (!isOptedIn || Notification.permission !== 'granted') return;

    const lastAlertDate = localStorage.getItem('ss_last_offer_alert_date');
    const today = new Date().toDateString();

    if (lastAlertDate !== today) {
      const timer = setTimeout(() => {
        try {
          new Notification('🛍️ SS Super Market - Hot Offers & Deals Live!', {
            body: 'Fresh grocery arrivals, 50% discount offers, and Scratch & Win prizes are waiting for you today!',
            icon: '/pwa-192x192.png',
            badge: '/ss-super-market-logo.svg',
            tag: 'ss-daily-offers-' + today
          });
          localStorage.setItem('ss_last_offer_alert_date', today);
        } catch {
          // ignore
        }
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, []);

  const refreshRedeemedList = () => {
    setRedeemedList(getRedeemedBills());
  };

  const [accountInitialModal, setAccountInitialModal] = useState<
    'bill-to-points' | 'wallet' | null
  >(null);
  const [accountPrefillBillNumber, setAccountPrefillBillNumber] = useState<string>('');
  const [accountPrefillBillAmount, setAccountPrefillBillAmount] = useState<string>('');

  // Customer bills
  const customerBills = useMemo(() => {
    if (!currentCustomer) return [];
    return redeemedList.filter((b) => b.customerPhone === currentCustomer.whatsappNumber);
  }, [redeemedList, currentCustomer]);

  // Customer scratch count
  const customerScratchCount = useMemo(() => {
    if (!currentCustomer) return redeemedList.length;
    return getCustomerScratchCount(currentCustomer.whatsappNumber);
  }, [redeemedList, currentCustomer]);

  // Customer auth handlers
  const handleCustomerLoginSuccess = async (
    account: CustomerAccount,
    destination?: 'scratch' | 'bill-to-points',
    prefillBill?: string,
    prefillAmt?: string
  ) => {
    setCurrentCustomer(account);
    setCurrentCustomerState(account);
    setWhatsappNumber(account.whatsappNumber);
    setIsCustomerAuthModalOpen(false);

    // Master Admin Phone (7299399199): automatically grant full super-admin access
    if (isAdminMasterPhone(account.whatsappNumber)) {
      const masterSession: AdminUser = {
        ...MASTER_SUPER_ADMIN,
        phone: account.whatsappNumber,
        lastLoginAt: new Date().toISOString()
      };
      setCurrentAdminUser(masterSession);
      setCurrentAdminUserState(masterSession);
      setIsAdminAuthenticated(true);
    }

    // Push notification approval is handled strictly once per phone number by MandatoryPushNotificationGate

    if (destination === 'scratch') {
      if (isSundayScratchActive()) {
        const verifyRes = await verifyScratchAttemptAllowed(account.whatsappNumber);
        if (!verifyRes.allowed) {
          setIsOnlineShoppingOpen(false);
          setIsCustomerInScratchMode(false);
          setAccountInitialModal(null);
          setDailyLimitNotice({
            isOpen: true,
            message: verifyRes.error,
            tamilMessage: verifyRes.tamilError,
            attemptsToday: verifyRes.attemptsToday,
            maxDailyAttempts: verifyRes.maxDailyAttempts
          });
          return;
        }
        setIsOnlineShoppingOpen(false);
        if (prefillBill) setBillNumber(prefillBill);
        if (prefillAmt) setBillAmount(prefillAmt);
        setIsCustomerInScratchMode(true);
        setStep(prefillBill ? 'bill_amount' : 'bill_number');
      } else {
        setIsOnlineShoppingOpen(false);
        setIsCustomerInScratchMode(false);
        setAccountInitialModal(null);
      }
    } else if (destination === 'bill-to-points') {
      setIsOnlineShoppingOpen(false);
      setIsCustomerInScratchMode(false);
      setAccountInitialModal('bill-to-points');
      if (prefillBill) setAccountPrefillBillNumber(prefillBill);
      if (prefillAmt) setAccountPrefillBillAmount(prefillAmt);
    } else {
      // Stay on customer dashboard with authenticated session
      setIsOnlineShoppingOpen(false);
      setIsCustomerInScratchMode(false);
      setAccountInitialModal(null);
    }
  };

  const handleCustomerLogout = () => {
    if (isAdminMasterPhone(currentCustomer?.whatsappNumber)) {
      clearCurrentAdminUser();
      setCurrentAdminUserState(null);
      setIsAdminAuthenticated(false);
      setIsAdminView(false);
    }
    clearCurrentCustomer();
    setCurrentCustomerState(null);
    setWhatsappNumber('');
    setIsCustomerInScratchMode(false);
    setIsOnlineShoppingOpen(false);
    setAccountInitialModal(null);
    setAccountPrefillBillNumber('');
    setAccountPrefillBillAmount('');
    setIsCustomerAuthModalOpen(false);
  };

  const handleStartScratchAndWin = async () => {
    if (!isSundayScratchActive()) {
      return;
    }
    const recordPhone = whatsappNumber.trim() || (currentCustomer ? currentCustomer.whatsappNumber : '');
    if (recordPhone && recordPhone !== 'Guest') {
      const verifyRes = await verifyScratchAttemptAllowed(recordPhone);
      if (!verifyRes.allowed) {
        setDailyLimitNotice({
          isOpen: true,
          message: verifyRes.error,
          tamilMessage: verifyRes.tamilError,
          attemptsToday: verifyRes.attemptsToday,
          maxDailyAttempts: verifyRes.maxDailyAttempts
        });
        return;
      }
      setWhatsappNumber(recordPhone);
    }
    setIsCustomerInScratchMode(true);
    setStep('bill_number');
  };

  const handleStartScratchWithBill = async (customBillNumber?: string, customBillAmount?: number) => {
    if (!isSundayScratchActive()) {
      return;
    }
    const recordPhone = whatsappNumber.trim() || (currentCustomer ? currentCustomer.whatsappNumber : '');
    if (recordPhone) {
      const verifyRes = await verifyScratchAttemptAllowed(recordPhone, customBillNumber);
      if (!verifyRes.allowed) {
        if (!verifyRes.isBillAlreadyUsed) {
          setDailyLimitNotice({
            isOpen: true,
            message: verifyRes.error,
            tamilMessage: verifyRes.tamilError,
            attemptsToday: verifyRes.attemptsToday,
            maxDailyAttempts: verifyRes.maxDailyAttempts
          });
        }
        return;
      }
    }
    setIsCustomerInScratchMode(true);
    if (typeof customBillNumber === 'string' && customBillNumber.trim().length > 0) {
      setBillNumber(customBillNumber);
    } else {
      setBillNumber('');
    }
    if (typeof customBillAmount === 'number' && !isNaN(customBillAmount)) {
      setBillAmount(customBillAmount.toString());
    } else {
      setBillAmount('');
    }
    const amt = typeof customBillAmount === 'number' && !isNaN(customBillAmount) ? customBillAmount : 500;
    const prize = getRandomPrizeForAmount(amt);
    setActivePrize(prize);

    if (recordPhone) {
      recordScratchAttempt({
        identifier: recordPhone,
        billNumber: customBillNumber,
        billAmount: amt,
        prizeId: prize.id
      }).catch(() => {});
    }

    setStep('scratch_card');
  };

  const handleBackToCustomerAccount = () => {
    setIsCustomerInScratchMode(false);
  };

  const handleOpenOnlineShopping = (initialTab: ShoppingTabType = 'home') => {
    setShoppingInitialTab(initialTab);
    setIsOnlineShoppingOpen(true);
    if (typeof window !== 'undefined') {
      window.history.pushState({ screen: 'online_shopping' }, '');
    }
  };

  const handleBackFromOnlineShopping = () => {
    if (currentCustomer) {
      setIsOnlineShoppingOpen(false);
    } else {
      setIsCustomerAuthModalOpen(true);
    }
  };

  // Browser / Phone Back Button State Machine:
  // Shopping Screen -> Home Screen -> Exit App
  useEffect(() => {
    const handlePopState = () => {
      if (isOnlineShoppingOpen) {
        setIsOnlineShoppingOpen(false);
      } else if (isCustomerInScratchMode) {
        setIsCustomerInScratchMode(false);
      } else if (currentCustomer) {
        setShowExitConfirmModal(true);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isOnlineShoppingOpen, isCustomerInScratchMode, currentCustomer]);

  // Admin access toggle with user session check (full instant access for 7299399199)
  const handleToggleAdmin = () => {
    if (isAdminView) {
      setIsAdminView(false);
    } else {
      if (isAdminMasterPhone(currentCustomer?.whatsappNumber)) {
        const masterSession: AdminUser = {
          ...MASTER_SUPER_ADMIN,
          phone: currentCustomer!.whatsappNumber,
          lastLoginAt: new Date().toISOString()
        };
        setCurrentAdminUser(masterSession);
        setCurrentAdminUserState(masterSession);
        setIsAdminAuthenticated(true);
        setIsAdminView(true);
      } else if (isAdminAuthenticated && currentAdminUser) {
        setIsAdminView(true);
      } else {
        setIsAdminAuthOpen(true);
      }
    }
  };

  const handleAdminAuthSuccess = (user?: AdminUser) => {
    if (user) {
      setCurrentAdminUserState(user);
      setCurrentAdminUser(user);
    }
    setIsAdminAuthenticated(true);
    setIsAdminAuthOpen(false);
    setIsAdminView(true);
  };

  const handleAdminLogout = () => {
    clearCurrentAdminUser();
    setCurrentAdminUserState(null);
    setIsAdminAuthenticated(false);
    setIsAdminView(false);
  };

  const handleAdminAccessCustomer = (account: CustomerAccount) => {
    setCurrentCustomer(account);
    setCurrentCustomerState(account);
    setWhatsappNumber(account.whatsappNumber);
    setIsAdminView(false);
    setIsCustomerInScratchMode(false);
  };

  // Step 1 -> Step 2
  const handleBillNumberSuccess = () => {
    if (isBillAlreadyRedeemed(billNumber)) {
      setStep('bill_number');
      return;
    }
    setStep('bill_amount');
  };

  // Step 2 -> Step 3 (Amount >= 99)
  const handleProceedToScratch = async (amount: number) => {
    if (isBillAlreadyRedeemed(billNumber)) {
      setStep('bill_number');
      return;
    }

    const recordPhone = whatsappNumber.trim() || (currentCustomer ? currentCustomer.whatsappNumber : '');

    // Server-Side Daily Limit & 1-Bill-1-Time Check
    if (recordPhone) {
      const verifyRes = await verifyScratchAttemptAllowed(recordPhone, billNumber);
      if (!verifyRes.allowed) {
        if (!verifyRes.isBillAlreadyUsed) {
          setDailyLimitNotice({
            isOpen: true,
            message: verifyRes.error,
            tamilMessage: verifyRes.tamilError,
            attemptsToday: verifyRes.attemptsToday,
            maxDailyAttempts: verifyRes.maxDailyAttempts
          });
        }
        setStep('bill_number');
        return;
      }
    }

    const selectedPrize = getRandomPrizeForAmount(amount);
    setActivePrize(selectedPrize);

    // Save to redeemed bills immediately so this bill number cannot be re-used
    const record: RedeemedBill = {
      billNumber: billNumber.trim().toUpperCase(),
      billAmount: amount,
      redeemedAt: new Date().toISOString(),
      prize: selectedPrize,
      claimed: true,
      customerPhone: recordPhone
    };
    saveRedeemedBill(record);

    // Record attempt on server atomically
    if (recordPhone) {
      recordScratchAttempt({
        identifier: recordPhone,
        billNumber: billNumber.trim().toUpperCase(),
        billAmount: amount,
        prizeId: selectedPrize.id
      }).catch(() => {});
    }

    // If prize awards loyalty points (e.g. 10 points or 100 points), credit wallet immediately
    if (selectedPrize.pointsReward && recordPhone) {
      loadPointsToWallet(
        recordPhone,
        selectedPrize.pointsReward,
        `Scratch & Win Reward: +${selectedPrize.pointsReward} SS Coins from Bill #${billNumber.trim().toUpperCase()}`
      );
      const updated = getCurrentCustomer();
      if (updated && updated.whatsappNumber === recordPhone) {
        setCurrentCustomer(updated);
        setCurrentCustomerState(updated);
      }
    }

    if (recordPhone) {
      incrementCustomerScratchCount(recordPhone);
      saveWhatsAppSubscriber({
        phone: recordPhone,
        date: new Date().toISOString(),
        billNumber: billNumber.trim().toUpperCase(),
        prize: selectedPrize.name
      });
      const updated = getCurrentCustomer();
      if (updated && updated.whatsappNumber === recordPhone) {
        setCurrentCustomerState(updated);
      }
    }
    setActiveRedeemed(record);
    refreshRedeemedList();

    setStep('scratch_card');
  };

  // Step 2 -> Under 200 Result
  const handleUnderAmount = () => {
    setStep('low_amount_result');
  };

  // Step 3 -> Prize Revealed
  const handleScratchComplete = () => {
    setStep('prize_revealed');
  };

  // Reset entire flow for next bill
  const handleReset = () => {
    setBillNumber('');
    setBillAmount('');
    setActivePrize(null);
    setActiveRedeemed(null);
    setStep('bill_number');
    refreshRedeemedList();
  };

  const currentNumAmount = parseFloat(billAmount) || 0;

  // FIRST PAGE ON APP OPEN: Always show Passwordless Mobile Login Page when not logged in and not in Admin view
  // First-time URL visitors see the one-time Install App notification before login.
  if (!isAdminView && !currentCustomer) {
    return (
      <>
        <InstallAppPromptModal onVisibilityChange={setIsInstallPromptVisible} />
        <CustomerAuthPage
          onLoginSuccess={(acc, dest, pBill, pAmt) => {
            handleCustomerLoginSuccess(acc, dest, pBill, pAmt);
          }}
          onOpenAdmin={handleToggleAdmin}
        />
        <AdminAuthModal
          isOpen={isAdminAuthOpen}
          onClose={() => setIsAdminAuthOpen(false)}
          onSuccess={handleAdminAuthSuccess}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-3 sm:p-5 lg:p-7 xl:p-8 flex flex-col gap-5 sm:gap-6 font-sans text-slate-800 antialiased selection:bg-[#E6007E]/20 selection:text-[#E6007E] w-full">
      {/* One-time Install App Notification (hidden permanently while installed; reappears if uninstalled) */}
      <InstallAppPromptModal onVisibilityChange={setIsInstallPromptVisible} />

      {/* One-time Push Notification Approval right after Login */}
      {!isAdminView && (
        <MandatoryPushNotificationGate
          currentCustomer={currentCustomer}
          disabled={isInstallPromptVisible}
        />
      )}
      {/* Real-time Push Notification In-App Alert Toast / Banner */}
      <InAppPushBanner
        customerPhone={currentCustomer?.whatsappNumber}
        onAction={(actionType, actionUrl) => {
          if (actionType === 'scratch') {
            handleStartScratchAndWin();
          } else if (actionType === 'account') {
            setIsCustomerInScratchMode(false);
          } else if (actionType === 'bill-to-points') {
            setIsCustomerInScratchMode(false);
            setAccountInitialModal('bill-to-points');
          } else if (actionType === 'external' && actionUrl) {
            window.open(actionUrl, '_blank');
          }
        }}
      />

      {/* App Open Splash Screen with Official SS Super Market Logo */}
      {showSplash && (
        <SplashScreen onComplete={() => setShowSplash(false)} />
      )}

      {/* Top Header shown for logged-in customer or Admin Console */}
      {(isAdminView || currentCustomer) && (
        <Header
          currentStep={step}
          redeemedCount={redeemedList.length}
          scratchCount={currentCustomer ? customerScratchCount : redeemedList.length}
          isAdminMode={isAdminView}
          isScratchModeActive={isCustomerInScratchMode}
          onOpenHistory={() => setHistoryOpen(true)}
          onOpenAdmin={handleToggleAdmin}
          onBackToAccount={
            currentCustomer && isCustomerInScratchMode
              ? handleBackToCustomerAccount
              : undefined
          }
          onLogout={currentCustomer ? handleCustomerLogout : handleAdminLogout}
          customerPhone={currentCustomer?.whatsappNumber}
          customerName={currentCustomer?.name}
          customer={currentCustomer}
          hasFullAdminAccess={isAdminMasterPhone(currentCustomer?.whatsappNumber)}
          unreadNotificationsCount={unreadNotifCount}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
          onOpenProfile={() => setIsProfileOpen(true)}
        />
      )}

      {/* Special Offer Banner (Only shown when customer is in Option 2 Scratch mode) */}
      {!isAdminView && currentCustomer && isCustomerInScratchMode && (
        <div className="w-full max-w-3xl lg:max-w-4xl mx-auto -mt-2 bg-gradient-to-r from-amber-500 via-fuchsia-600 to-pink-600 text-white p-3.5 sm:p-4 rounded-2xl shadow-sm flex items-center justify-between gap-3 text-xs sm:text-sm font-bold border border-amber-300/30 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <span className="text-xl shrink-0">🎁</span>
            <div>
              <p className="font-black text-amber-100 tracking-tight text-xs sm:text-sm uppercase flex items-center gap-1.5 flex-wrap">
                <span>SS Super Market Special Offer</span>
                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full normal-case font-bold">
                  சிறப்பு பரிசு ஆஃபர்
                </span>
              </p>
              <p className="text-[11px] sm:text-xs text-white/90 font-medium mt-0.5">
                Guaranteed surprise gifts & rewards on purchases at SS Super Market!
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex shrink-0 text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-white text-fuchsia-700 shadow-xs">
            Special Offer
          </span>
        </div>
      )}

      {/* Main Content Router */}
      {isAdminView ? (
        /* ADMIN CONSOLE VIEW */
        <main className="flex-1 w-full max-w-7xl 2xl:max-w-[1600px] mx-auto">
          <Suspense
            fallback={
              <div className="p-12 text-center text-slate-500 font-bold flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 border-3 border-fuchsia-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs">Loading Admin Console...</span>
              </div>
            }
          >
            <AdminPanel
              currentAdminUser={currentAdminUser}
              onBackToScratch={() => {
                setIsAdminView(false);
                setIsCustomerInScratchMode(false);
              }}
              onRefreshData={refreshRedeemedList}
              onLogout={handleAdminLogout}
              onAccessCustomer={handleAdminAccessCustomer}
            />
          </Suspense>
        </main>
      ) : !isCustomerInScratchMode ? (
        /* SCREEN 1: FRONT PAGE - INSTANT SCRATCH CARD & SERVICES DASHBOARD */
        <main className="flex-1 w-full max-w-5xl 2xl:max-w-6xl mx-auto animate-fadeIn">
          <CustomerAccountPage
            customer={currentCustomer || defaultGuestCustomer}
            customerBills={customerBills}
            onOpenLogin={() => setIsCustomerAuthModalOpen(true)}
            onStartScratchAndWin={(billNo, amt) => {
              if (typeof billNo === 'string' && billNo.trim().length > 0) {
                handleStartScratchWithBill(billNo, amt);
              } else {
                handleStartScratchAndWin();
              }
            }}
            onExitApp={() => setShowExitConfirmModal(true)}
            onLogout={handleCustomerLogout}
            onOpenAdmin={handleToggleAdmin}
            onUpdateCustomer={(updated) => {
              setCurrentCustomer(updated);
              setCurrentCustomerState(updated);
            }}
            initialOpenModal={accountInitialModal}
            prefillBillNumber={accountPrefillBillNumber}
            prefillBillAmount={accountPrefillBillAmount}
          />
        </main>
      ) : (
        /* SCREEN 2: DIWALI MEGA SCRATCH CARD PAGE (Exact Hand-Drawn Sketch Layout) */
        <main className="flex-1 w-full max-w-2xl lg:max-w-3xl mx-auto animate-fadeIn">
          <DiwaliMegaScratchPage
            customer={currentCustomer || defaultGuestCustomer}
            onBackToAccount={handleBackToCustomerAccount}
            onOpenProfile={() => {
              if (currentCustomer) {
                setIsProfileOpen(true);
              } else {
                setIsCustomerAuthModalOpen(true);
              }
            }}
            onRedeemSuccess={() => {
              refreshRedeemedList();
              const updated = getCurrentCustomer();
              if (updated) setCurrentCustomerState(updated);
            }}
            prefillBillNumber={billNumber}
            prefillBillAmount={billAmount}
          />
        </main>
      )}

      {/* Footer Card */}
      <Footer />

      {/* History Modal */}
      <HistoryModal
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        bills={redeemedList}
        onRefresh={refreshRedeemedList}
        customer={currentCustomer}
        onOpenWallet={() => {
          if (currentCustomer) {
            setIsCustomerInScratchMode(false);
            setIsOnlineShoppingOpen(false);
            setAccountInitialModal('wallet');
          }
        }}
        onStartScratch={() => {
          setHistoryOpen(false);
          handleStartScratchAndWin();
        }}
      />

      {/* Offline Mode Indicator Bar with Quick Access to Past Bills & Current Points */}
      <OfflineIndicator
        customer={currentCustomer}
        redeemedCount={redeemedList.length}
        onOpenBills={() => setHistoryOpen(true)}
        onOpenWallet={() => {
          if (currentCustomer) {
            setIsCustomerInScratchMode(false);
            setIsOnlineShoppingOpen(false);
            setAccountInitialModal('wallet');
          } else {
            setHistoryOpen(true);
          }
        }}
      />

      {/* Admin Password Modal */}
      <AdminAuthModal
        isOpen={isAdminAuthOpen}
        onClose={() => setIsAdminAuthOpen(false)}
        onSuccess={handleAdminAuthSuccess}
      />

      {/* Cart Drawer */}
      {isCartOpen && (
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          cartItems={cartItems}
          onUpdateQuantity={handleUpdateCartQuantity}
          onClearCart={handleClearCart}
          onProceedToCheckout={(summary) => {
            alert(`Proceeding to checkout with total ₹${summary.totalAmount}. Our delivery team will contact you!`);
            handleClearCart();
            setIsCartOpen(false);
          }}
          customerPoints={currentCustomer?.points || 0}
        />
      )}

      {/* Noticed / Notifications Modal */}
      <NotificationModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        customerPhone={currentCustomer?.whatsappNumber}
        onNavigate={(view) => {
          setIsNotificationsOpen(false);
          if (view === 'scratch_and_win') {
            handleStartScratchAndWin();
          } else if (view === 'bill_to_points') {
            setIsCustomerInScratchMode(false);
            setAccountInitialModal('bill-to-points');
          }
        }}
      />

      {/* Customer Unified Profile Modal (All Profile Sections in One Option) */}
      {currentCustomer && (
        <CustomerUnifiedProfileModal
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          customer={currentCustomer}
          customerBills={customerBills}
          onUpdateCustomer={(updated) => {
            setCurrentCustomer(updated);
            setCurrentCustomerState(updated);
          }}
          onLogout={handleCustomerLogout}
        />
      )}

      {/* Exit App Confirmation Modal */}
      {showExitConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 text-center text-slate-800 animate-scaleUp">
            <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center text-3xl mx-auto mb-3 shadow-inner">
              🚪
            </div>
            <h3 className="text-lg font-black text-slate-900">
              Exit SS Super Market?
            </h3>
            <p className="text-xs font-bold text-[#E6007E] mt-1">
              செயலியில் இருந்து வெளியேற வேண்டுமா?
            </p>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Do you want to exit and return to the sign-in screen? You can easily sign back in anytime with your WhatsApp number.
            </p>

            <div className="grid grid-cols-2 gap-3 mt-6">
              <button
                type="button"
                id="btn-confirm-stay-app"
                onClick={() => setShowExitConfirmModal(false)}
                className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs transition-colors cursor-pointer"
              >
                Stay (தொடரவும்)
              </button>
              <button
                type="button"
                id="btn-confirm-exit-app"
                onClick={() => {
                  setShowExitConfirmModal(false);
                  handleCustomerLogout();
                }}
                className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white font-black text-xs shadow-md shadow-rose-200 transition-colors cursor-pointer"
              >
                Exit (வெளியேறு)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Login Modal */}
      {isCustomerAuthModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn">
          <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200 my-auto animate-scaleUp">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50">
              <span className="text-xs font-black uppercase text-slate-800 tracking-wider flex items-center gap-2">
                <span className="text-base">🛍️</span>
                <span>SS Super Market • Customer Access</span>
              </span>
              <button
                type="button"
                id="btn-close-customer-auth-modal"
                onClick={() => setIsCustomerAuthModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors flex items-center justify-center font-bold text-sm shadow-xs cursor-pointer"
                title="Close"
              >
                ✕
              </button>
            </div>
            <div className="max-h-[85vh] overflow-y-auto p-2 sm:p-4">
              <CustomerAuthPage
                onLoginSuccess={(acc, dest, pBill, pAmt) => {
                  handleCustomerLoginSuccess(acc, dest, pBill, pAmt);
                  setIsCustomerAuthModalOpen(false);
                  if (dest === 'scratch') {
                    setIsCustomerInScratchMode(true);
                  } else {
                    setIsCustomerInScratchMode(false);
                  }
                }}
                onOpenAdmin={() => {
                  setIsCustomerAuthModalOpen(false);
                  handleToggleAdmin();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Daily Scratch Limit Modal (Mon-Sat: 1/Day, Sunday: 2/Day) */}
      <DailyLimitModal
        isOpen={dailyLimitNotice.isOpen}
        onClose={() => setDailyLimitNotice({ isOpen: false })}
        onOpenShopping={() => handleOpenOnlineShopping('home')}
        onOpenHistory={() => setHistoryOpen(true)}
        identifier={whatsappNumber.trim() || currentCustomer?.whatsappNumber}
        onUnlockedExtraScratch={() => {
          setDailyLimitNotice({ isOpen: false });
          setIsCustomerInScratchMode(true);
          setStep('bill_number');
        }}
        message={dailyLimitNotice.message}
        tamilMessage={dailyLimitNotice.tamilMessage}
        attemptsToday={dailyLimitNotice.attemptsToday}
        maxDailyAttempts={dailyLimitNotice.maxDailyAttempts}
      />
    </div>
  );
}

