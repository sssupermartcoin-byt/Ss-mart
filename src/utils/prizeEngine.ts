import {
  Prize,
  RedeemedBill,
  CustomerAccount,
  CashVoucher,
  WalletTransaction,
  CoinTransferRecord,
  SSCoinRequest,
  EarnedBillRecord,
  FreeNapkinClaim,
  FreeNapkinPeriodDetails,
  FreeNapkinDeliveryAddress,
  NapkinOrderStatus,
  AdminSlideBanner,
  SlideshowConfig,
  PushNotification,
  PushSubscriber,
  BannerActionType
} from '../types';
import { soundEffects } from './audioEffects';
import { PTW_IMAGES, SLIDE_IMAGES } from '../assets/ptwImages';
import {
  fetchRemoteCustomerWallet,
  initCustomerWalletAndTransferSync,
  syncCoinRequestToFirestore,
  syncCoinTransferToFirestore,
  syncCustomerWalletToFirestore
} from './coinTransferSync';
import {
  DAILY_BILL_CONFIG_EVENT,
  getActiveStartingBillNumber,
  syncBillToWinEntryToFirestore
} from './dailyBillConfig';
import {
  deletePushSubscriberFromFirestore,
  normalizePhone10,
  syncPushSubscriberToFirestore
} from './adminDirectoryAndPushSync';

export { DAILY_BILL_CONFIG_EVENT, getActiveStartingBillNumber };

const CUSTOMERS_KEY = 'ss_customer_accounts';
const CURRENT_CUSTOMER_KEY = 'ss_current_customer';
const CASH_VOUCHERS_KEY = 'ss_super_market_cash_vouchers_v1';
const WALLET_TXNS_KEY = 'ss_super_market_wallet_txns_v1';
const COIN_TRANSFERS_KEY = 'ss_coin_transfers_v1';
const SS_COIN_REQUESTS_KEY = 'ss_super_market_coin_requests_v1';
const EARNED_BILLS_KEY = 'ss_super_market_earned_bills_v1';
const FREE_NAPKINS_KEY = 'ss_free_napkin_claims_v1';

// Customer Wallet Conversion Rate: 1000 SS Coins = ₹100 Cash, 100 Rs = 1 SS Coin
export const POINTS_CONVERSION_RATE = {
  POINTS_PER_STEP: 1000,
  CASH_PER_STEP: 100, // ₹100
  POINTS_PER_100_RS: 1 // 100 Rs = 1 SS Coin
};


// Prize tiers defined as requested by the user:
export const PRIZE_TIERS = {
  // Slab 1: ₹99 to ₹149
  // 99 to 149 = butter luck next time / 5 points (ithula maximum butter luck next time maximum varanum)
  TIER_99_149: [
    {
      id: 'better-luck-149',
      name: 'Better Luck Next Time',
      tamilName: 'அடுத்த முறை முயற்சிக்கவும்',
      category: 'Notice',
      description: 'More shop, more rewards, more savings in SS Super Market',
      tag: '₹99 - ₹149 Tier',
      minAmount: 99,
      maxAmount: 149,
      iconName: 'HeartHandshake',
      winProbability: 90
    },
    {
      id: 'wallet-5-points-149',
      name: '5 SS Coins Reward',
      tamilName: 'வாலட் 5 SS காயின்கள்',
      category: 'SS Coin',
      description: 'Instant 5 SS Coins credited to your SS Coin Wallet',
      tag: '₹99 - ₹149 Tier',
      minAmount: 99,
      maxAmount: 149,
      iconName: 'Coins',
      pointsReward: 5,
      winProbability: 10
    }
  ],

  // Slab 2: ₹150 to ₹299
  // 150 to 299= butter luck next time / 5 points / Medimix Shampoo 2rs (1 saram)
  TIER_150_299: [
    {
      id: 'better-luck-299',
      name: 'Better Luck Next Time',
      tamilName: 'அடுத்த முறை முயற்சிக்கவும்',
      category: 'Notice',
      description: 'More shop, more rewards, more savings in SS Super Market',
      tag: '₹150 - ₹299 Tier',
      minAmount: 150,
      maxAmount: 299,
      iconName: 'HeartHandshake',
      winProbability: 40
    },
    {
      id: 'wallet-5-points-299',
      name: '5 SS Coins Reward',
      tamilName: 'வாலட் 5 SS காயின்கள்',
      category: 'SS Coin',
      description: 'Instant 5 SS Coins credited to your SS Coin Wallet',
      tag: '₹150 - ₹299 Tier',
      minAmount: 150,
      maxAmount: 299,
      iconName: 'Coins',
      pointsReward: 5,
      winProbability: 30
    },
    {
      id: 'medimix-shampoo-2rs-1saram',
      name: 'Medimix Shampoo ₹2 (1 Saram)',
      tamilName: 'மேடிமிக்ஸ் ஷாம்பு ₹2 (1 சரம்)',
      category: 'Personal Care',
      description: 'Herbal hair care Medimix shampoo ₹2 strip (1 saram)',
      tag: '₹150 - ₹299 Tier',
      minAmount: 150,
      maxAmount: 299,
      iconName: 'Sparkles',
      winProbability: 30
    }
  ],

  // Slab 3: ₹300 to ₹699
  // 300 to 699 = medimix Shampoo (16 pies) / Swestik garlic paste 5rs (5 pies)
  TIER_300_699: [
    {
      id: 'medimix-shampoo-16pcs',
      name: 'Medimix Shampoo (16 pcs)',
      tamilName: 'மேடிமிக்ஸ் ஷாம்பு (16 பாக்கெட்)',
      category: 'Personal Care',
      description: 'Herbal hair care Medimix shampoo pack (16 pcs)',
      tag: '₹300 - ₹699 Tier',
      minAmount: 300,
      maxAmount: 699,
      iconName: 'Sparkles',
      winProbability: 50
    },
    {
      id: 'swastik-garlic-paste-5rs-5pcs-300',
      name: 'Swastik Garlic Paste ₹5 (5 pcs)',
      tamilName: 'ஸ்வஸ்திக் பூண்டு பேஸ்ட் ₹5 (5 பாக்கெட்)',
      category: 'Cooking & Spices',
      description: 'Fresh & aromatic Swastik Garlic Paste ₹5 (5 pcs)',
      tag: '₹300 - ₹699 Tier',
      minAmount: 300,
      maxAmount: 699,
      iconName: 'PackageCheck',
      winProbability: 50
    }
  ],

  // Slab 4: ₹700 to ₹999
  // 700 to 999= Swestik 50ml ghee(1) / Koyas 5 pies Sambrani
  TIER_700_999: [
    {
      id: 'swastik-50ml-ghee-700',
      name: 'Swastik 50ml Ghee (1)',
      tamilName: 'ஸ்வஸ்திக் நெய் 50 மி.லி (1)',
      category: 'Dairy & Cooking',
      description: 'Pure traditional Swastik Cow Ghee 50ml (1 piece)',
      tag: '₹700 - ₹999 Tier',
      minAmount: 700,
      maxAmount: 999,
      iconName: 'Flame',
      winProbability: 50
    },
    {
      id: 'koyas-5pcs-sambrani-700',
      name: 'Koyas 5 pcs Sambrani',
      tamilName: 'கோயாஸ் 5 எண்ணிக்கை சாம்பிராணி',
      category: 'Puja & Fragrance',
      description: 'Fragrant divine Koyas 5 pcs cup sambrani',
      tag: '₹700 - ₹999 Tier',
      minAmount: 700,
      maxAmount: 999,
      iconName: 'Flame',
      winProbability: 50
    }
  ],

  // Slab 5: ₹1000 to ₹1499
  // 1000 to 1499 = Koyas Cup Sambrani 10 pies (1 box) / Swistik 50g ghee (1p) / campa 500ml Juice
  TIER_1000_1499: [
    {
      id: 'koyas-cup-sambrani-10pcs-1000',
      name: 'Koyas Cup Sambrani 10 pcs (1 Box)',
      tamilName: 'கோயாஸ் கப் சாம்பிராணி 10 எண்ணிக்கை (1 பாக்ஸ்)',
      category: 'Puja & Fragrance',
      description: 'Divine fragrance Koyas 10 pcs cup sambrani (1 box)',
      tag: '₹1000 - ₹1499 Tier',
      minAmount: 1000,
      maxAmount: 1499,
      iconName: 'Flame',
      winProbability: 34
    },
    {
      id: 'swastik-50g-ghee-1p',
      name: 'Swastik 50g Ghee (1p)',
      tamilName: 'ஸ்வஸ்திக் பசு நெய் 50 கிராம் (1 பாக்கெட்)',
      category: 'Dairy & Cooking',
      description: 'Pure traditional Swastik Cow Ghee 50g (1 piece)',
      tag: '₹1000 - ₹1499 Tier',
      minAmount: 1000,
      maxAmount: 1499,
      iconName: 'Flame',
      winProbability: 33
    },
    {
      id: 'campa-500ml-juice-1000',
      name: 'Campa 500ml Juice',
      tamilName: 'கேம்பா 500மி.லி ஜூஸ்',
      category: 'Beverages',
      description: 'Refreshing chilled Campa 500ml Juice bottle',
      tag: '₹1000 - ₹1499 Tier',
      minAmount: 1000,
      maxAmount: 1499,
      iconName: 'CupSoda',
      winProbability: 33
    }
  ],

  // Slab 6: ₹1500 to ₹1999
  // 1500 to 1999 = Swestik 100g ghee / Gulobjam Mix (Aachi 1Pies) / koyas cup sambrani 10 pies / Campa 2.5l Juice
  TIER_1500_1999: [
    {
      id: 'swastik-100g-ghee-1500',
      name: 'Swastik 100g Ghee',
      tamilName: 'ஸ்வஸ்திக் நெய் 100 கிராம்',
      category: 'Dairy & Cooking',
      description: 'Pure rich traditional Swastik Cow Ghee 100g',
      tag: '₹1500 - ₹1999 Tier',
      minAmount: 1500,
      maxAmount: 1999,
      iconName: 'Flame',
      winProbability: 25
    },
    {
      id: 'gulab-jamun-mix-aachi-1p-1500',
      name: 'Gulab Jamun Mix (Aachi 1 pc)',
      tamilName: 'குலாப் ஜாமுன் மிக்ஸ் (ஆச்சி 1 பாக்கெட்)',
      category: 'Sweets & Desserts',
      description: 'Festive sweet treat Aachi Gulab Jamun Mix (1 piece)',
      tag: '₹1500 - ₹1999 Tier',
      minAmount: 1500,
      maxAmount: 1999,
      iconName: 'PackageCheck',
      winProbability: 25
    },
    {
      id: 'koyas-cup-sambrani-10pcs-1500',
      name: 'Koyas Cup Sambrani 10 pcs',
      tamilName: 'கோயாஸ் கப் சாம்பிராணி 10 எண்ணிக்கை',
      category: 'Puja & Fragrance',
      description: 'Divine Koyas 10 pcs cup sambrani family pack',
      tag: '₹1500 - ₹1999 Tier',
      minAmount: 1500,
      maxAmount: 1999,
      iconName: 'Flame',
      winProbability: 25
    },
    {
      id: 'campa-2-5l-juice-1500',
      name: 'Campa 2.5L Juice',
      tamilName: 'கேம்பா 2.5 லிட்டர் ஜூஸ்',
      category: 'Beverages',
      description: 'Mega family party pack Campa 2.5 Litre Juice bottle',
      tag: '₹1500 - ₹1999 Tier',
      minAmount: 1500,
      maxAmount: 1999,
      iconName: 'CupSoda',
      winProbability: 25
    }
  ],

  // Slab 7: ₹2000+
  // 2000 + = Swestik 100g ghee / Swestik 50g perungayam set / gulub Jam Set / Ditok Harbik (1 pies ) / Koyas cup sambrani 10 pies box
  TIER_2000_PLUS: [
    {
      id: 'swastik-100g-ghee-2000',
      name: 'Swastik 100g Ghee',
      tamilName: 'ஸ்வஸ்திக் நெய் 100 கிராம்',
      category: 'Dairy & Cooking',
      description: 'Pure rich traditional Swastik Cow Ghee 100g',
      tag: '₹2000+ Super Tier',
      minAmount: 2000,
      maxAmount: 99999,
      iconName: 'Flame',
      winProbability: 20
    },
    {
      id: 'swastik-50g-perungayam-set-2000',
      name: 'Swastik 50g Perungayam Set',
      tamilName: 'ஸ்வஸ்திக் பெருங்காயம் 50 கிராம் செட்',
      category: 'Groceries & Spices',
      description: 'Authentic aromatic Swastik Asafoetida (Perungayam) special set',
      tag: '₹2000+ Super Tier',
      minAmount: 2000,
      maxAmount: 99999,
      iconName: 'PackageCheck',
      winProbability: 20
    },
    {
      id: 'gulab-jamun-set-2000',
      name: 'Gulab Jamun Set',
      tamilName: 'குலாப் ஜாமுன் ஸ்பெஷல் செட்',
      category: 'Sweets & Desserts',
      description: 'Delightful festive Gulab Jamun sweet maker set',
      tag: '₹2000+ Super Tier',
      minAmount: 2000,
      maxAmount: 99999,
      iconName: 'PackageCheck',
      winProbability: 20
    },
    {
      id: 'ditok-harpic-1pc-2000',
      name: 'Ditok Harpic (1 pc)',
      tamilName: 'டிடாக் ஹார்பிக் டாய்லெட் கிளீனர் (1 பாட்டில்)',
      category: 'Home & Hygiene',
      description: 'Deep hygiene specialist Ditok Harpic toilet cleaner (1 pc)',
      tag: '₹2000+ Super Tier',
      minAmount: 2000,
      maxAmount: 99999,
      iconName: 'ShieldCheck',
      winProbability: 20
    },
    {
      id: 'koyas-sambrani-10pcs-box-2000',
      name: 'Koyas Cup Sambrani 10 pcs Box',
      tamilName: 'கோயாஸ் கப் சாம்பிராணி 10 எண்ணிக்கை பெட்டி',
      category: 'Puja & Fragrance',
      description: 'Premium divine Koyas 10 pcs cup sambrani box',
      tag: '₹2000+ Super Tier',
      minAmount: 2000,
      maxAmount: 99999,
      iconName: 'Flame',
      winProbability: 20
    }
  ],

  // Compatibility getters for legacy lookups
  get TIER_99_179() { return this.TIER_99_149; },
  get TIER_180_199() { return this.TIER_150_299; },
  get TIER_150_199() { return this.TIER_150_299; },
  get TIER_200_349() { return this.TIER_300_699; },
  get TIER_400_599() { return this.TIER_300_699; },
  get TIER_600_999() { return this.TIER_700_999; },
  get TIER_1500_PLUS() { return this.TIER_2000_PLUS; },
  get TIER_99_199() { return [...this.TIER_99_149, ...this.TIER_150_299]; },
  get TIER_200_500() { return this.TIER_300_699; },
  get TIER_501_999() { return this.TIER_700_999; }
};

// ==================== DYNAMIC SCRATCH CARD PRIZES ENGINE ====================
// "Admin panel la scratch card prize details edit panuraah options add panuu athaa prize evaloo peruku varanum and new prize add panuraah options ready pannu permanent ah"
export const SCRATCH_PRIZES_STORAGE_KEY = 'ss_scratch_prizes_catalog_v5';

// In-memory cache of scratch prizes
let inMemoryScratchPrizes: Prize[] | null = null;
let isSyncingScratchPrizes = false;

// Default initial catalog
export const DEFAULT_CATALOG_PRIZES: Prize[] = [
  // Slab 1: ₹99 - ₹149 (maximum better luck next time)
  {
    id: 'better-luck-149',
    name: 'Better Luck Next Time',
    tamilName: 'அடுத்த முறை முயற்சிக்கவும்',
    category: 'Notice',
    description: 'More shop, more rewards, more savings in SS Super Market',
    tamilDescription: 'அடுத்த முறை சிறப்பு பரிசுகள் காத்திருக்கின்றன',
    tag: '₹99 - ₹149 Tier',
    minAmount: 99,
    maxAmount: 149,
    iconName: 'HeartHandshake',
    maxWinners: 0, // 0 = Unlimited
    currentWins: 0,
    winProbability: 90, // Maximum probability for Better Luck Next Time
    isActive: true,
    tierKey: 'TIER_99_149'
  },
  {
    id: 'wallet-5-points-149',
    name: '5 SS Coins Reward',
    tamilName: 'வாலட் 5 SS காயின்கள்',
    category: 'SS Coin',
    description: 'Instant 5 SS Coins credited to your SS Coin Wallet',
    tamilDescription: '5 SS காயின்கள் உங்கள் வாலட்டில் உடனடியாக சேர்க்கப்படும்',
    tag: '₹99 - ₹149 Tier',
    minAmount: 99,
    maxAmount: 149,
    iconName: 'Coins',
    pointsReward: 5,
    maxWinners: 200,
    currentWins: 0,
    winProbability: 10,
    isActive: true,
    tierKey: 'TIER_99_149'
  },

  // Slab 2: ₹150 - ₹299
  // 150 to 299= butter luck next time / 5 points / Medimix Shampoo 2rs (1 saram)
  {
    id: 'better-luck-299',
    name: 'Better Luck Next Time',
    tamilName: 'அடுத்த முறை முயற்சிக்கவும்',
    category: 'Notice',
    description: 'More shop, more rewards, more savings in SS Super Market',
    tamilDescription: 'அடுத்த முறை சிறப்பு பரிசுகள் காத்திருக்கின்றன',
    tag: '₹150 - ₹299 Tier',
    minAmount: 150,
    maxAmount: 299,
    iconName: 'HeartHandshake',
    maxWinners: 0,
    currentWins: 0,
    winProbability: 40,
    isActive: true,
    tierKey: 'TIER_150_299'
  },
  {
    id: 'wallet-5-points-299',
    name: '5 SS Coins Reward',
    tamilName: 'வாலட் 5 SS காயின்கள்',
    category: 'SS Coin',
    description: 'Instant 5 SS Coins credited to your SS Coin Wallet',
    tamilDescription: '5 SS காயின்கள் உங்கள் வாலட்டில் உடனடியாக சேர்க்கப்படும்',
    tag: '₹150 - ₹299 Tier',
    minAmount: 150,
    maxAmount: 299,
    iconName: 'Coins',
    pointsReward: 5,
    maxWinners: 150,
    currentWins: 0,
    winProbability: 30,
    isActive: true,
    tierKey: 'TIER_150_299'
  },
  {
    id: 'medimix-shampoo-2rs-1saram',
    name: 'Medimix Shampoo ₹2 (1 Saram)',
    tamilName: 'மேடிமிக்ஸ் ஷாம்பு ₹2 (1 சரம்)',
    category: 'Personal Care',
    description: 'Herbal hair care Medimix shampoo ₹2 strip (1 saram)',
    tamilDescription: 'மேடிமிக்ஸ் மூலிகை ஷாம்பு ₹2 (1 சரம் பேக்)',
    tag: '₹150 - ₹299 Tier',
    minAmount: 150,
    maxAmount: 299,
    iconName: 'Sparkles',
    maxWinners: 100,
    currentWins: 0,
    winProbability: 30,
    isActive: true,
    tierKey: 'TIER_150_299'
  },

  // Slab 3: ₹300 - ₹699
  // 300 to 699 = medimix Shampoo (16 pies) / Swestik garlic paste 5rs (5 pies)
  {
    id: 'medimix-shampoo-16pcs',
    name: 'Medimix Shampoo (16 pcs)',
    tamilName: 'மேடிமிக்ஸ் ஷாம்பு (16 பாக்கெட்)',
    category: 'Personal Care',
    description: 'Herbal hair care Medimix shampoo pack (16 pcs)',
    tamilDescription: 'மூலிகை கூந்தல் பாதுகாப்பு மேடிமிக்ஸ் ஷாம்பு 16 பாக்கெட்',
    tag: '₹300 - ₹699 Tier',
    minAmount: 300,
    maxAmount: 699,
    iconName: 'Sparkles',
    maxWinners: 35,
    currentWins: 0,
    winProbability: 50,
    isActive: true,
    tierKey: 'TIER_300_699'
  },
  {
    id: 'swastik-garlic-paste-5rs-5pcs-300',
    name: 'Swastik Garlic Paste ₹5 (5 pcs)',
    tamilName: 'ஸ்வஸ்திக் பூண்டு பேஸ்ட் ₹5 (5 பாக்கெட்)',
    category: 'Cooking & Spices',
    description: 'Fresh & aromatic Swastik Garlic Paste ₹5 (5 pcs)',
    tamilDescription: 'மணமணக்கும் ஸ்வஸ்திக் பூண்டு பேஸ்ட் ₹5 (5 பாக்கெட்)',
    tag: '₹300 - ₹699 Tier',
    minAmount: 300,
    maxAmount: 699,
    iconName: 'PackageCheck',
    maxWinners: 35,
    currentWins: 0,
    winProbability: 50,
    isActive: true,
    tierKey: 'TIER_300_699'
  },

  // Slab 4: ₹700 - ₹999
  // 700 to 999= Swestik 50ml ghee(1) / Koyas 5 pies Sambrani
  {
    id: 'swastik-50ml-ghee-700',
    name: 'Swastik 50ml Ghee (1)',
    tamilName: 'ஸ்வஸ்திக் நெய் 50 மி.லி (1)',
    category: 'Dairy & Cooking',
    description: 'Pure traditional Swastik Cow Ghee 50ml (1 piece)',
    tamilDescription: 'தூய சுவையான ஸ்வஸ்திக் பசு நெய் 50 மி.லி (1 எண்ணிக்கை)',
    tag: '₹700 - ₹999 Tier',
    minAmount: 700,
    maxAmount: 999,
    iconName: 'Flame',
    maxWinners: 20,
    currentWins: 0,
    winProbability: 50,
    isActive: true,
    tierKey: 'TIER_700_999'
  },
  {
    id: 'koyas-5pcs-sambrani-700',
    name: 'Koyas 5 pcs Sambrani',
    tamilName: 'கோயாஸ் 5 எண்ணிக்கை சாம்பிராணி',
    category: 'Puja & Fragrance',
    description: 'Fragrant divine Koyas 5 pcs cup sambrani',
    tamilDescription: 'கோயாஸ் தெய்வீக கப் சாம்பிராணி 5 எண்ணிக்கை',
    tag: '₹700 - ₹999 Tier',
    minAmount: 700,
    maxAmount: 999,
    iconName: 'Flame',
    maxWinners: 20,
    currentWins: 0,
    winProbability: 50,
    isActive: true,
    tierKey: 'TIER_700_999'
  },

  // Slab 5: ₹1000 - ₹1499
  // 1000 to 1499 = Koyas Cup Sambrani 10 pies (1 box) / Swistik 50g ghee (1p) / campa 500ml Juice
  {
    id: 'koyas-cup-sambrani-10pcs-1000',
    name: 'Koyas Cup Sambrani 10 pcs (1 Box)',
    tamilName: 'கோயாஸ் கப் சாம்பிராணி 10 எண்ணிக்கை (1 பாக்ஸ்)',
    category: 'Puja & Fragrance',
    description: 'Divine fragrance Koyas 10 pcs cup sambrani (1 box)',
    tamilDescription: 'பூஜைக்கான தெய்வீக கோயாஸ் 10 கப் சாம்பிராணி 1 பாக்ஸ்',
    tag: '₹1000 - ₹1499 Tier',
    minAmount: 1000,
    maxAmount: 1499,
    iconName: 'Flame',
    maxWinners: 15,
    currentWins: 0,
    winProbability: 34,
    isActive: true,
    tierKey: 'TIER_1000_1499'
  },
  {
    id: 'swastik-50g-ghee-1p',
    name: 'Swastik 50g Ghee (1p)',
    tamilName: 'ஸ்வஸ்திக் பசு நெய் 50 கிராம் (1 பாக்கெட்)',
    category: 'Dairy & Cooking',
    description: 'Pure traditional Swastik Cow Ghee 50g (1 piece)',
    tamilDescription: 'தூய சுவையான ஸ்வஸ்திக் பசு நெய் 50 கிராம்',
    tag: '₹1000 - ₹1499 Tier',
    minAmount: 1000,
    maxAmount: 1499,
    iconName: 'Flame',
    maxWinners: 15,
    currentWins: 0,
    winProbability: 33,
    isActive: true,
    tierKey: 'TIER_1000_1499'
  },
  {
    id: 'campa-500ml-juice-1000',
    name: 'Campa 500ml Juice',
    tamilName: 'கேம்பா 500மி.லி ஜூஸ்',
    category: 'Beverages',
    description: 'Refreshing chilled Campa 500ml Juice bottle',
    tamilDescription: 'சுவையான கேம்பா 500மி.லி குளிர்பானம்',
    tag: '₹1000 - ₹1499 Tier',
    minAmount: 1000,
    maxAmount: 1499,
    iconName: 'CupSoda',
    maxWinners: 15,
    currentWins: 0,
    winProbability: 33,
    isActive: true,
    tierKey: 'TIER_1000_1499'
  },

  // Slab 6: ₹1500 - ₹1999
  // 1500 to 1999 = Swestik 100g ghee / Gulobjam Mix (Aachi 1Pies) / koyas cup sambrani 10 pies / Campa 2.5l Juice
  {
    id: 'swastik-100g-ghee-1500',
    name: 'Swastik 100g Ghee',
    tamilName: 'ஸ்வஸ்திக் நெய் 100 கிராம்',
    category: 'Dairy & Cooking',
    description: 'Pure rich traditional Swastik Cow Ghee 100g',
    tamilDescription: 'தூய சுவையான ஸ்வஸ்திக் பசு நெய் 100 கிராம்',
    tag: '₹1500 - ₹1999 Tier',
    minAmount: 1500,
    maxAmount: 1999,
    iconName: 'Flame',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 25,
    isActive: true,
    tierKey: 'TIER_1500_1999'
  },
  {
    id: 'gulab-jamun-mix-aachi-1p-1500',
    name: 'Gulab Jamun Mix (Aachi 1 pc)',
    tamilName: 'குலாப் ஜாமுன் மிக்ஸ் (ஆச்சி 1 பாக்கெட்)',
    category: 'Sweets & Desserts',
    description: 'Festive sweet treat Aachi Gulab Jamun Mix (1 piece)',
    tamilDescription: 'சுவையான ஆச்சி குலாப் ஜாமுன் மிக்ஸ் (1 பாக்கெட்)',
    tag: '₹1500 - ₹1999 Tier',
    minAmount: 1500,
    maxAmount: 1999,
    iconName: 'PackageCheck',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 25,
    isActive: true,
    tierKey: 'TIER_1500_1999'
  },
  {
    id: 'koyas-cup-sambrani-10pcs-1500',
    name: 'Koyas Cup Sambrani 10 pcs',
    tamilName: 'கோயாஸ் கப் சாம்பிராணி 10 எண்ணிக்கை',
    category: 'Puja & Fragrance',
    description: 'Divine Koyas 10 pcs cup sambrani family pack',
    tamilDescription: 'பூஜைக்கான தெய்வீக கோயாஸ் 10 கப் சாம்பிராணி',
    tag: '₹1500 - ₹1999 Tier',
    minAmount: 1500,
    maxAmount: 1999,
    iconName: 'Flame',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 25,
    isActive: true,
    tierKey: 'TIER_1500_1999'
  },
  {
    id: 'campa-2-5l-juice-1500',
    name: 'Campa 2.5L Juice',
    tamilName: 'கேம்பா 2.5 லிட்டர் ஜூஸ்',
    category: 'Beverages',
    description: 'Mega family party pack Campa 2.5 Litre Juice bottle',
    tamilDescription: 'குடும்ப சிறப்பு பேக் கேம்பா 2.5 லிட்டர் குளிர்பானம்',
    tag: '₹1500 - ₹1999 Tier',
    minAmount: 1500,
    maxAmount: 1999,
    iconName: 'CupSoda',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 25,
    isActive: true,
    tierKey: 'TIER_1500_1999'
  },

  // Slab 7: ₹2000+ Super Tier
  // 2000 + = Swestik 100g ghee / Swestik 50g perungayam set / gulub Jam Set / Ditok Harbik (1 pies ) / Koyas cup sambrani 10 pies box
  {
    id: 'swastik-100g-ghee-2000',
    name: 'Swastik 100g Ghee',
    tamilName: 'ஸ்வஸ்திக் நெய் 100 கிராம்',
    category: 'Dairy & Cooking',
    description: 'Pure rich traditional Swastik Cow Ghee 100g',
    tamilDescription: 'தூய பாரம்பரிய ஸ்வஸ்திக் பசு நெய் 100 கிராம்',
    tag: '₹2000+ Super Tier',
    minAmount: 2000,
    maxAmount: 99999,
    iconName: 'Flame',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 20,
    isActive: true,
    tierKey: 'TIER_2000_PLUS'
  },
  {
    id: 'swastik-50g-perungayam-set-2000',
    name: 'Swastik 50g Perungayam Set',
    tamilName: 'ஸ்வஸ்திக் பெருங்காயம் 50 கிராம் செட்',
    category: 'Groceries & Spices',
    description: 'Authentic aromatic Swastik Asafoetida (Perungayam) special set',
    tamilDescription: 'உயர்தர ஸ்வஸ்திக் பெருங்காயம் 50 கிராம் சிறப்பு செட்',
    tag: '₹2000+ Super Tier',
    minAmount: 2000,
    maxAmount: 99999,
    iconName: 'PackageCheck',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 20,
    isActive: true,
    tierKey: 'TIER_2000_PLUS'
  },
  {
    id: 'gulab-jamun-set-2000',
    name: 'Gulab Jamun Set',
    tamilName: 'குலாப் ஜாமுன் ஸ்பெஷல் செட்',
    category: 'Sweets & Desserts',
    description: 'Delightful festive Gulab Jamun sweet maker set',
    tamilDescription: 'இனிமையான பண்டிகை கால குலாப் ஜாமுன் செட்',
    tag: '₹2000+ Super Tier',
    minAmount: 2000,
    maxAmount: 99999,
    iconName: 'PackageCheck',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 20,
    isActive: true,
    tierKey: 'TIER_2000_PLUS'
  },
  {
    id: 'ditok-harpic-1pc-2000',
    name: 'Ditok Harpic (1 pc)',
    tamilName: 'டிடாக் ஹார்பிக் டாய்லெட் கிளீனர் (1 பாட்டில்)',
    category: 'Home & Hygiene',
    description: 'Deep hygiene specialist Ditok Harpic toilet cleaner (1 pc)',
    tamilDescription: 'டிடாக் ஹார்பிக் பிரீமியம் டாய்லெட் கிளீனர் 1 பாட்டில்',
    tag: '₹2000+ Super Tier',
    minAmount: 2000,
    maxAmount: 99999,
    iconName: 'ShieldCheck',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 20,
    isActive: true,
    tierKey: 'TIER_2000_PLUS'
  },
  {
    id: 'koyas-sambrani-10pcs-box-2000',
    name: 'Koyas Cup Sambrani 10 pcs Box',
    tamilName: 'கோயாஸ் கப் சாம்பிராணி 10 எண்ணிக்கை பெட்டி',
    category: 'Puja & Fragrance',
    description: 'Premium divine Koyas 10 pcs cup sambrani box',
    tamilDescription: 'கோயாஸ் பிரீமியம் 10 கப் சாம்பிராணி குடும்ப பெட்டி',
    tag: '₹2000+ Super Tier',
    minAmount: 2000,
    maxAmount: 99999,
    iconName: 'Flame',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 20,
    isActive: true,
    tierKey: 'TIER_2000_PLUS'
  }
];

// Calculate accurate win counts for any prize based on redeemed bills
export function getPrizeWinCount(prizeId: string, prizeName: string): number {
  try {
    const bills = getRedeemedBills();
    const cleanId = (prizeId || '').toLowerCase().trim();
    const cleanName = (prizeName || '').toLowerCase().trim();

    return bills.filter((b) => {
      const bId = (b.prize?.id || '').toLowerCase().trim();
      const bName = (b.prize?.name || '').toLowerCase().trim();
      return (cleanId && bId === cleanId) || (cleanName && bName === cleanName);
    }).length;
  } catch {
    return 0;
  }
}

// Get remaining quota for a prize ("athaa prize evaloo peruku varanum")
export function getPrizeRemainingQuota(prize: Prize): {
  maxWinners: number;
  currentWins: number;
  remaining: number;
  isExhausted: boolean;
  isUnlimited: boolean;
} {
  const maxWinners = Number(prize.maxWinners) || 0;
  const recordedWins = getPrizeWinCount(prize.id, prize.name);
  const currentWins = Math.max(recordedWins, prize.currentWins || 0);
  const isUnlimited = maxWinners <= 0;
  const remaining = isUnlimited ? Infinity : Math.max(0, maxWinners - currentWins);
  const isExhausted = !isUnlimited && remaining <= 0;

  return {
    maxWinners,
    currentWins,
    remaining,
    isExhausted,
    isUnlimited
  };
}

// Get all stored scratch prizes (with local cache and background server sync)
export function getStoredScratchPrizes(): Prize[] {
  if (inMemoryScratchPrizes && inMemoryScratchPrizes.length > 0) {
    return inMemoryScratchPrizes;
  }

  try {
    const raw = localStorage.getItem(SCRATCH_PRIZES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        inMemoryScratchPrizes = parsed;
        // Kick off background server sync
        triggerBackgroundSync();
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Error reading scratch prizes from localStorage:', err);
  }

  // Fallback to default catalog
  inMemoryScratchPrizes = [...DEFAULT_CATALOG_PRIZES];
  try {
    localStorage.setItem(SCRATCH_PRIZES_STORAGE_KEY, JSON.stringify(inMemoryScratchPrizes));
  } catch {}
  triggerBackgroundSync();
  return inMemoryScratchPrizes;
}

// Helper to trigger background sync with backend /api/scratch-prizes
function triggerBackgroundSync() {
  if (typeof window === 'undefined' || isSyncingScratchPrizes) return;
  setTimeout(() => {
    syncScratchPrizesWithServer().catch((e) => console.warn('Background scratch prizes sync error:', e));
  }, 500);
}

// Full server sync (Loads permanent prizes from server)
export async function syncScratchPrizesWithServer(): Promise<Prize[]> {
  if (isSyncingScratchPrizes) return inMemoryScratchPrizes || DEFAULT_CATALOG_PRIZES;
  isSyncingScratchPrizes = true;

  try {
    const res = await fetch('/api/scratch-prizes');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.success && Array.isArray(data.prizes) && data.prizes.length > 0) {
      // Merge with live redeemed bills win counts
      const enriched: Prize[] = data.prizes.map((p: Prize) => {
        const liveWins = getPrizeWinCount(p.id, p.name);
        return {
          ...p,
          currentWins: Math.max(liveWins, p.currentWins || 0)
        };
      });

      inMemoryScratchPrizes = enriched;
      try {
        localStorage.setItem(SCRATCH_PRIZES_STORAGE_KEY, JSON.stringify(enriched));
      } catch {}
      return enriched;
    }
  } catch (err) {
    console.warn('Could not sync scratch prizes with server:', err);
  } finally {
    isSyncingScratchPrizes = false;
  }

  return inMemoryScratchPrizes || DEFAULT_CATALOG_PRIZES;
}

// Save or Update a Scratch Prize (Permanent to Server & LocalStorage)
export async function saveCustomScratchPrize(prizeData: Partial<Prize> & { name: string }): Promise<Prize> {
  const prizes = getStoredScratchPrizes();
  const id = prizeData.id || `prize-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date().toISOString();

  const existingIdx = prizes.findIndex((p) => p.id === id);
  const existing = existingIdx >= 0 ? prizes[existingIdx] : null;

  const fullPrize: Prize = {
    id,
    name: prizeData.name.trim(),
    tamilName: prizeData.tamilName?.trim() || existing?.tamilName || '',
    category: prizeData.category?.trim() || existing?.category || 'General Gift',
    description: prizeData.description?.trim() || existing?.description || '',
    tamilDescription: prizeData.tamilDescription?.trim() || existing?.tamilDescription || '',
    tag: prizeData.tag?.trim() || existing?.tag || `₹${prizeData.minAmount || 99}+ Tier`,
    minAmount: prizeData.minAmount !== undefined ? Number(prizeData.minAmount) : (existing?.minAmount ?? 99),
    maxAmount: prizeData.maxAmount !== undefined ? Number(prizeData.maxAmount) : (existing?.maxAmount ?? 99999),
    iconName: prizeData.iconName || existing?.iconName || 'Gift',
    pointsReward: prizeData.pointsReward !== undefined ? Number(prizeData.pointsReward) : existing?.pointsReward,
    // Quota: "athaa prize evaloo peruku varanum"
    maxWinners: prizeData.maxWinners !== undefined ? Math.max(0, Number(prizeData.maxWinners)) : (existing?.maxWinners ?? 0),
    currentWins: prizeData.currentWins !== undefined ? Math.max(0, Number(prizeData.currentWins)) : (existing?.currentWins ?? 0),
    winProbability: prizeData.winProbability !== undefined ? Math.max(1, Math.min(100, Number(prizeData.winProbability))) : (existing?.winProbability ?? 50),
    isActive: prizeData.isActive !== undefined ? Boolean(prizeData.isActive) : (existing?.isActive ?? true),
    tierKey: prizeData.tierKey || existing?.tierKey || 'CUSTOM',
    imageUrl: prizeData.imageUrl || existing?.imageUrl || '',
    badge: prizeData.badge || existing?.badge || '',
    prizeType: prizeData.prizeType || existing?.prizeType || (prizeData.pointsReward ? 'points' : 'gift'),
    createdAt: existing?.createdAt || now,
    updatedAt: now
  };

  // Update in-memory & localStorage
  if (existingIdx >= 0) {
    prizes[existingIdx] = fullPrize;
  } else {
    prizes.push(fullPrize);
  }
  inMemoryScratchPrizes = [...prizes];
  try {
    localStorage.setItem(SCRATCH_PRIZES_STORAGE_KEY, JSON.stringify(inMemoryScratchPrizes));
  } catch {}

  // Persist to server API permanently
  try {
    const endpoint = existing ? `/api/scratch-prizes/${id}` : '/api/scratch-prizes';
    const method = existing ? 'PUT' : 'POST';
    await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fullPrize)
    });
  } catch (err) {
    console.error('Failed to persist prize to server:', err);
  }

  return fullPrize;
}

// Delete a scratch prize permanently
export async function deleteCustomScratchPrize(prizeId: string): Promise<boolean> {
  const prizes = getStoredScratchPrizes();
  const filtered = prizes.filter((p) => p.id !== prizeId);
  inMemoryScratchPrizes = filtered;
  try {
    localStorage.setItem(SCRATCH_PRIZES_STORAGE_KEY, JSON.stringify(filtered));
  } catch {}

  try {
    await fetch(`/api/scratch-prizes/${prizeId}`, { method: 'DELETE' });
  } catch (err) {
    console.error('Failed to delete prize from server:', err);
  }

  return true;
}

// Reset scratch prizes to factory defaults
export async function resetScratchPrizesToDefaults(): Promise<Prize[]> {
  inMemoryScratchPrizes = [...DEFAULT_CATALOG_PRIZES];
  try {
    localStorage.setItem(SCRATCH_PRIZES_STORAGE_KEY, JSON.stringify(inMemoryScratchPrizes));
  } catch {}

  try {
    await fetch('/api/scratch-prizes/reset', { method: 'POST' });
  } catch (err) {
    console.error('Failed to reset prizes on server:', err);
  }

  return inMemoryScratchPrizes;
}

// Record a win for a prize and increment quota tracking
export function recordPrizeWin(prizeId: string): void {
  if (!prizeId) return;

  // 1. Update in-memory & localStorage
  const prizes = getStoredScratchPrizes();
  const prize = prizes.find((p) => p.id === prizeId);
  if (prize) {
    prize.currentWins = (prize.currentWins || 0) + 1;
    prize.updatedAt = new Date().toISOString();
    inMemoryScratchPrizes = [...prizes];
    try {
      localStorage.setItem(SCRATCH_PRIZES_STORAGE_KEY, JSON.stringify(inMemoryScratchPrizes));
    } catch {}
  }

  // 2. Notify server permanently
  if (typeof window !== 'undefined') {
    fetch('/api/scratch-prizes/record-win', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prizeId })
    }).catch(() => {});
  }
}

// ==================== DAILY SCRATCH LIMIT CLIENT ENGINE (MON-SAT: 1/DAY, SUNDAY: 2/DAY) ====================
export const MAX_DAILY_SCRATCH_ATTEMPTS = 1;
export const DAILY_ATTEMPTS_LOCAL_KEY = 'ss_daily_scratch_attempts_v1';
export const DAILY_PAID_CREDITS_LOCAL_KEY = 'ss_daily_paid_scratch_credits_v1';

export interface DailyScratchStatus {
  success: boolean;
  identifier: string;
  date: string;
  isSunday?: boolean;
  attemptsToday: number;
  baseDailyAttempts?: number;
  paidExtraCredits?: number;
  maxDailyAttempts: number;
  remainingAttempts: number;
  isLimitReached: boolean;
  resetsInSeconds?: number;
  message?: string;
  tamilMessage?: string;
}

// In-memory cache for snappy UI
let cachedDailyStatus: { key: string; status: DailyScratchStatus; timestamp: number } | null = null;

// Get local date key in IST (fallback)
export function getClientTodayDateKeyIST(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function isSundayIST(): boolean {
  try {
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short'
    }).format(new Date());
    return weekday === 'Sun';
  } catch {
    return new Date().getDay() === 0;
  }
}

export function getDailyScratchMaxAttemptsIST(): number {
  return isSundayIST() ? 4 : 3;
}

export function getLocalDailyPaidCredits(identifier: string): number {
  try {
    const raw = localStorage.getItem(DAILY_PAID_CREDITS_LOCAL_KEY);
    if (!raw) return 0;
    const data = JSON.parse(raw);
    const date = getClientTodayDateKeyIST();
    const cleanId = (identifier || 'guest').replace(/[^0-9a-zA-Z]/g, '').slice(-10) || 'guest';
    if (data[date] && data[date][cleanId] !== undefined) {
      return Number(data[date][cleanId]) || 0;
    }
  } catch {}
  return 0;
}

export function setLocalDailyPaidCredits(identifier: string, credits: number): void {
  try {
    const raw = localStorage.getItem(DAILY_PAID_CREDITS_LOCAL_KEY);
    const data = raw ? JSON.parse(raw) : {};
    const date = getClientTodayDateKeyIST();
    const cleanId = (identifier || 'guest').replace(/[^0-9a-zA-Z]/g, '').slice(-10) || 'guest';
    if (!data[date]) data[date] = {};
    data[date][cleanId] = credits;
    localStorage.setItem(DAILY_PAID_CREDITS_LOCAL_KEY, JSON.stringify(data));
    cachedDailyStatus = null;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('ss_daily_scratch_updated', {
          detail: {
            identifier: cleanId,
            paidExtraCredits: credits,
            maxDailyAttempts: getDailyScratchMaxAttemptsIST() + credits
          }
        })
      );
    }
  } catch {}
}

// Read local cache of attempts
export function getLocalDailyAttempts(identifier: string): number {
  try {
    const raw = localStorage.getItem(DAILY_ATTEMPTS_LOCAL_KEY);
    if (!raw) return 0;
    const data = JSON.parse(raw);
    const date = getClientTodayDateKeyIST();
    const cleanId = (identifier || 'guest').replace(/[^0-9a-zA-Z]/g, '').slice(-10) || 'guest';
    if (data[date] && data[date][cleanId] !== undefined) {
      return Number(data[date][cleanId]) || 0;
    }
  } catch {}
  return 0;
}

export function setLocalDailyAttempts(identifier: string, count: number): void {
  try {
    const raw = localStorage.getItem(DAILY_ATTEMPTS_LOCAL_KEY);
    const data = raw ? JSON.parse(raw) : {};
    const date = getClientTodayDateKeyIST();
    const cleanId = (identifier || 'guest').replace(/[^0-9a-zA-Z]/g, '').slice(-10) || 'guest';
    if (!data[date]) data[date] = {};
    data[date][cleanId] = count;
    localStorage.setItem(DAILY_ATTEMPTS_LOCAL_KEY, JSON.stringify(data));
    const maxNow = getDailyScratchMaxAttemptsIST() + getLocalDailyPaidCredits(cleanId);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('ss_daily_scratch_updated', {
          detail: { identifier: cleanId, count, maxDailyAttempts: maxNow }
        })
      );
    }
  } catch {}
}

// Fetch daily status from server with local fallback
export async function getDailyScratchStatus(identifier?: string): Promise<DailyScratchStatus> {
  const cleanId = (identifier || '').replace(/[^0-9a-zA-Z]/g, '').slice(-10);
  const date = getClientTodayDateKeyIST();
  const baseMax = getDailyScratchMaxAttemptsIST();
  const localPaid = getLocalDailyPaidCredits(cleanId);
  const maxDailyFallback = baseMax + localPaid;
  const isSun = isSundayIST();
  const cacheKey = `${cleanId || 'guest'}#${date}#${maxDailyFallback}`;

  // Return fresh cache if less than 1.5 seconds old
  if (cachedDailyStatus && cachedDailyStatus.key === cacheKey && Date.now() - cachedDailyStatus.timestamp < 1500) {
    return cachedDailyStatus.status;
  }

  const localAttempts = getLocalDailyAttempts(cleanId);

  try {
    const res = await fetch(`/api/scratch/daily-status?identifier=${encodeURIComponent(cleanId)}`);
    if (res.ok) {
      const data: DailyScratchStatus = await res.json();
      if (data && data.success) {
        const serverPaid = Number(data.paidExtraCredits) || 0;
        const effectivePaid = Math.max(serverPaid, localPaid);
        const effectiveMax = baseMax + effectivePaid;
        // If server has more attempts than local, trust server; if local has more (offline), keep max
        const effectiveAttempts = Math.max(Number(data.attemptsToday) || 0, localAttempts);
        const effectiveRemaining = Math.max(0, effectiveMax - effectiveAttempts);
        const effectiveReached = effectiveAttempts >= effectiveMax;
        const synced: DailyScratchStatus = {
          ...data,
          isSunday: isSun,
          attemptsToday: effectiveAttempts,
          baseDailyAttempts: baseMax,
          paidExtraCredits: effectivePaid,
          maxDailyAttempts: effectiveMax,
          remainingAttempts: effectiveRemaining,
          isLimitReached: effectiveReached
        };
        cachedDailyStatus = {
          key: `${cleanId || 'guest'}#${date}#${effectiveMax}`,
          status: synced,
          timestamp: Date.now()
        };
        if (effectivePaid !== localPaid) {
          setLocalDailyPaidCredits(cleanId, effectivePaid);
        }
        if (effectiveAttempts !== localAttempts) {
          setLocalDailyAttempts(cleanId, effectiveAttempts);
        }
        return synced;
      }
    }
  } catch (err) {
    // Offline / fallback to local storage
  }

  const remaining = Math.max(0, maxDailyFallback - localAttempts);
  const isReached = localAttempts >= maxDailyFallback;

  const fallbackStatus: DailyScratchStatus = {
    success: true,
    identifier: cleanId || 'guest',
    date,
    isSunday: isSun,
    attemptsToday: localAttempts,
    baseDailyAttempts: baseMax,
    paidExtraCredits: localPaid,
    maxDailyAttempts: maxDailyFallback,
    remainingAttempts: remaining,
    isLimitReached: isReached,
    message: isReached
      ? `Daily scratch limit reached (${localAttempts}/${maxDailyFallback} used today). Pay ₹2 to unlock 1 extra scratch card.`
      : `${localAttempts} of ${maxDailyFallback} attempts used today.`,
    tamilMessage: isReached
      ? `இன்றைய தினசரி ஸ்கிராட்ச் வரம்பு முடிந்தது (${localAttempts}/${maxDailyFallback}). ₹2 செலுத்தி 1 கூடுதல் ஸ்கிராட்ச் பெறலாம்.`
      : `இன்று ${localAttempts}/${maxDailyFallback} முறை பயன்படுத்தப்பட்டது.`
  };

  cachedDailyStatus = { key: cacheKey, status: fallbackStatus, timestamp: Date.now() };
  return fallbackStatus;
}

// Pre-verify before proceeding to scratch
export async function verifyScratchAttemptAllowed(
  identifier?: string,
  billNumber?: string
): Promise<{
  allowed: boolean;
  attemptsToday: number;
  baseDailyAttempts?: number;
  paidExtraCredits?: number;
  maxDailyAttempts: number;
  remainingAttempts: number;
  isBillAlreadyUsed?: boolean;
  usedIn?: string;
  error?: string;
  tamilError?: string;
}> {
  const cleanId = (identifier || '').replace(/[^0-9a-zA-Z]/g, '').slice(-10);
  const baseMax = getDailyScratchMaxAttemptsIST();
  const localPaid = getLocalDailyPaidCredits(cleanId);
  const maxDailyLocal = baseMax + localPaid;
  const local = getLocalDailyAttempts(cleanId);

  // Instant local 1-bill-1-time check across Scratch Card, Bill to Win, Bill to Points, Cash Vouchers
  if (billNumber && billNumber.trim().length >= 3) {
    const status = checkBillStatusAnywhere(billNumber);
    if (status.isUsed) {
      return {
        allowed: false,
        attemptsToday: local,
        baseDailyAttempts: baseMax,
        paidExtraCredits: localPaid,
        maxDailyAttempts: maxDailyLocal,
        remainingAttempts: Math.max(0, maxDailyLocal - local),
        isBillAlreadyUsed: true,
        usedIn: status.usedIn,
        error: status.message || `Bill #${billNumber.trim().toUpperCase()} has already been used. 1 bill = 1 time use only.`,
        tamilError:
          status.message ||
          `பில் எண் #${billNumber.trim().toUpperCase()} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`
      };
    }
  }

  try {
    const res = await fetch('/api/scratch/verify-attempt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: cleanId, billNumber })
    });

    const data = await res.json();
    const effectivePaid = Math.max(Number(data.paidExtraCredits) || 0, localPaid);
    const effectiveMax = baseMax + effectivePaid;
    const effectiveAttempts = Math.max(Number(data.attemptsToday) || 0, local);

    if (res.status === 409 || data.isBillAlreadyUsed) {
      return {
        allowed: false,
        attemptsToday: effectiveAttempts,
        baseDailyAttempts: baseMax,
        paidExtraCredits: effectivePaid,
        maxDailyAttempts: effectiveMax,
        remainingAttempts: Math.max(0, effectiveMax - effectiveAttempts),
        isBillAlreadyUsed: true,
        usedIn: data.usedIn,
        error: data.error || 'This bill has already been used. One bill = 1 time use only!',
        tamilError:
          data.tamilError || 'இந்த பில் எண் ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.'
      };
    }

    if (res.status === 429 || !data.allowed || effectiveAttempts >= effectiveMax) {
      return {
        allowed: false,
        attemptsToday: effectiveAttempts || effectiveMax,
        baseDailyAttempts: baseMax,
        paidExtraCredits: effectivePaid,
        maxDailyAttempts: effectiveMax,
        remainingAttempts: 0,
        error: data.error || `Daily scratch limit reached (${effectiveAttempts}/${effectiveMax} used today). Pay ₹2 to unlock 1 extra scratch card.`,
        tamilError: data.tamilError || `இன்றைய தினசரி ஸ்கிராட்ச் வரம்பு முடிந்தது (${effectiveAttempts}/${effectiveMax}). ₹2 செலுத்தி 1 கூடுதல் ஸ்கிராட்ச் பெறலாம்.`
      };
    }

    return {
      allowed: true,
      attemptsToday: effectiveAttempts,
      baseDailyAttempts: baseMax,
      paidExtraCredits: effectivePaid,
      maxDailyAttempts: effectiveMax,
      remainingAttempts: Math.max(0, effectiveMax - effectiveAttempts)
    };
  } catch {
    if (local >= maxDailyLocal) {
      return {
        allowed: false,
        attemptsToday: local,
        baseDailyAttempts: baseMax,
        paidExtraCredits: localPaid,
        maxDailyAttempts: maxDailyLocal,
        remainingAttempts: 0,
        error: `Daily scratch limit reached (${local}/${maxDailyLocal} used today). Pay ₹2 to unlock 1 extra scratch card!`,
        tamilError: `இன்றைய தினசரி ஸ்கிராட்ச் வரம்பு முடிந்தது (${local}/${maxDailyLocal}). ₹2 செலுத்தி 1 கூடுதல் ஸ்கிராட்ச் பெறலாம்.`
      };
    }
    return {
      allowed: true,
      attemptsToday: local,
      baseDailyAttempts: baseMax,
      paidExtraCredits: localPaid,
      maxDailyAttempts: maxDailyLocal,
      remainingAttempts: Math.max(0, maxDailyLocal - local)
    };
  }
}

// Unlock 1 extra scratch card for ₹2 by verifying password server-side
export async function unlockPaidExtraScratchAttempt(params: {
  identifier?: string;
  password: string;
}): Promise<{
  success: boolean;
  status?: DailyScratchStatus;
  error?: string;
  tamilError?: string;
}> {
  const cleanId = (params.identifier || '').replace(/[^0-9a-zA-Z]/g, '').slice(-10);
  try {
    const res = await fetch('/api/scratch/unlock-paid-attempt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: cleanId,
        password: params.password
      })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || 'Incorrect verification password.',
        tamilError: data.tamilError || 'தவறான கடவுச்சொல்! சரியான கடவுச்சொல்லை உள்ளிடவும்.'
      };
    }

    cachedDailyStatus = null;
    if (typeof data.paidExtraCredits === 'number') {
      setLocalDailyPaidCredits(cleanId, data.paidExtraCredits);
    }
    if (typeof data.attemptsToday === 'number') {
      setLocalDailyAttempts(cleanId, data.attemptsToday);
    }

    const refreshedStatus: DailyScratchStatus = {
      success: true,
      identifier: data.identifier || cleanId || 'guest',
      date: data.date || getClientTodayDateKeyIST(),
      isSunday: data.isSunday ?? isSundayIST(),
      attemptsToday: Number(data.attemptsToday) || 0,
      baseDailyAttempts: Number(data.baseDailyAttempts) || getDailyScratchMaxAttemptsIST(),
      paidExtraCredits: Number(data.paidExtraCredits) || 1,
      maxDailyAttempts: Number(data.maxDailyAttempts) || getDailyScratchMaxAttemptsIST() + 1,
      remainingAttempts: Number(data.remainingAttempts) || 1,
      isLimitReached: Boolean(data.isLimitReached),
      message: data.message,
      tamilMessage: data.tamilMessage
    };

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('ss_daily_scratch_updated', {
          detail: { identifier: cleanId }
        })
      );
    }

    return {
      success: true,
      status: refreshedStatus
    };
  } catch {
    return {
      success: false,
      error: 'Unable to verify password right now. Please try again.',
      tamilError: 'சரிபார்ப்பில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.'
    };
  }
}

// Record an attempt on the server and local storage
export async function recordScratchAttempt(data: {
  identifier?: string;
  billNumber?: string;
  billAmount?: number;
  prizeId?: string;
}): Promise<{
  success: boolean;
  attemptsToday: number;
  maxDailyAttempts: number;
  remainingAttempts: number;
  isLimitReached: boolean;
  error?: string;
}> {
  const cleanId = (data.identifier || '').replace(/[^0-9a-zA-Z]/g, '').slice(-10);
  const baseMax = getDailyScratchMaxAttemptsIST();
  const localPaid = getLocalDailyPaidCredits(cleanId);
  const maxDailyLocal = baseMax + localPaid;

  try {
    const res = await fetch('/api/scratch/record-attempt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: cleanId,
        billNumber: data.billNumber,
        billAmount: data.billAmount,
        prizeId: data.prizeId
      })
    });

    const json = await res.json();
    const effectiveMax = Number(json.maxDailyAttempts) || maxDailyLocal;
    if (res.status === 429 || json.isLimitReached) {
      const count = Math.max(Number(json.attemptsToday) || 0, effectiveMax);
      cachedDailyStatus = null;
      if (typeof json.paidExtraCredits === 'number') {
        setLocalDailyPaidCredits(cleanId, json.paidExtraCredits);
      }
      setLocalDailyAttempts(cleanId, count);
      return {
        success: res.ok,
        attemptsToday: count,
        maxDailyAttempts: effectiveMax,
        remainingAttempts: 0,
        isLimitReached: true,
        error: json.error || `Daily scratch limit reached (${count}/${effectiveMax}).`
      };
    }

    if (json.success) {
      const count = Number(json.attemptsToday) || 1;
      cachedDailyStatus = null;
      if (typeof json.paidExtraCredits === 'number') {
        setLocalDailyPaidCredits(cleanId, json.paidExtraCredits);
      }
      setLocalDailyAttempts(cleanId, count);
      return {
        success: true,
        attemptsToday: count,
        maxDailyAttempts: effectiveMax,
        remainingAttempts: Math.max(0, effectiveMax - count),
        isLimitReached: count >= effectiveMax
      };
    }
  } catch {}

  // Local fallback
  const nextCount = getLocalDailyAttempts(cleanId) + 1;
  cachedDailyStatus = null;
  setLocalDailyAttempts(cleanId, nextCount);

  return {
    success: nextCount <= maxDailyLocal,
    attemptsToday: nextCount,
    maxDailyAttempts: maxDailyLocal,
    remainingAttempts: Math.max(0, maxDailyLocal - nextCount),
    isLimitReached: nextCount >= maxDailyLocal
  };
}

// Main function to select a prize for a given bill amount
// Enforces "athaa prize evaloo peruku varanum" (Winner Quota)
export function getRandomPrizeForAmount(amount: number): Prize {
  if (amount < 99) {
    return {
      id: 'none',
      name: 'Better Luck Next Time',
      tamilName: 'அடுத்த முறை முயற்சிக்கவும்',
      category: 'Notice',
      description: 'More shop, more rewards, more savings in SS Super Market',
      tag: 'Below ₹99',
      minAmount: 0,
      maxAmount: 98,
      iconName: 'HeartHandshake',
      maxWinners: 0,
      currentWins: 0,
      winProbability: 100,
      isActive: true
    };
  }

  const allPrizes = getStoredScratchPrizes();

  // Find all active prizes matching this bill amount
  const matchingPrizes = allPrizes.filter((p) => {
    if (p.isActive === false) return false;
    const min = p.minAmount !== undefined ? p.minAmount : 99;
    const max = p.maxAmount !== undefined ? p.maxAmount : 99999;
    return amount >= min && amount <= max;
  });

  // Filter out prizes that have already reached their max quota!
  // "athaa prize evaloo peruku varanum"
  const availablePrizes = matchingPrizes.filter((p) => {
    const quotaInfo = getPrizeRemainingQuota(p);
    return !quotaInfo.isExhausted;
  });

  // If available prizes exist that have not reached quota, pick one using weighted random
  if (availablePrizes.length > 0) {
    // Check if there's custom probability weights
    const totalWeight = availablePrizes.reduce((sum, p) => sum + (p.winProbability || 50), 0);
    let rand = Math.random() * totalWeight;

    for (const prize of availablePrizes) {
      const weight = prize.winProbability || 50;
      if (rand <= weight) {
        return prize;
      }
      rand -= weight;
    }

    return availablePrizes[0];
  }

  // Fallback: If all prizes in this tier reached quota, return an unlimited fallback
  // (e.g. Points reward or Better Luck Next Time so customer gets valid scratch card)
  const unlimitedFallback = matchingPrizes.find((p) => !p.maxWinners || p.maxWinners <= 0);
  if (unlimitedFallback) {
    return unlimitedFallback;
  }

  // Default universal fallback
  return {
    id: 'wallet-points-fallback',
    name: '5 SS Coins Reward',
    tamilName: 'வாலட் 5 SS காயின்கள்',
    category: 'SS Coin',
    description: 'Instant 5 SS Coins credited to your SS Coin Wallet',
    tag: 'SS Coin Reward',
    minAmount: 99,
    maxAmount: 99999,
    iconName: 'Coins',
    pointsReward: 5,
    maxWinners: 0,
    currentWins: 0,
    winProbability: 100,
    isActive: true
  };
}

export function isExistingCustomer(phone: string): boolean {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  if (!cleanPhone) return false;
  return getCustomerAccounts().some((a) => a.whatsappNumber === cleanPhone);
}

const STORAGE_KEY = 'ss_super_market_redeemed_bills_v1';
const SUBSCRIBERS_KEY = 'ss_whatsapp_subscribers';

export function getRedeemedBills(): RedeemedBill[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export const MIN_BILL_NUMBER = 67800;

export function validateMinimumBillNumber(
  val: string,
  minBill?: number
): { isValid: boolean; numericVal: number; message?: string } {
  const effectiveMin =
    typeof minBill === 'number' && minBill > 0 ? Math.floor(minBill) : getActiveStartingBillNumber();
  const trimmed = val.trim();
  if (!trimmed) {
    return {
      isValid: false,
      numericVal: 0,
      message: 'தயவுசெய்து பில் எண்ணை உள்ளிடவும் (Please enter bill number).'
    };
  }
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) {
    return {
      isValid: false,
      numericVal: 0,
      message: `பில் எண் ${effectiveMin} அல்லது அதற்கு மேல் இருக்க வேண்டும் (Bill number must start at ${effectiveMin} or above).`
    };
  }
  const num = parseInt(digits, 10);
  if (num < effectiveMin) {
    return {
      isValid: false,
      numericVal: num,
      message: `பில் எண் ${effectiveMin} அல்லது அதற்கு மேல் இருக்க வேண்டும் (Bill number must start at ${effectiveMin} or above. You entered: ${num}).`
    };
  }
  return { isValid: true, numericVal: num };
}

export function normalizeBillCode(str: string): string {
  return str.trim().toUpperCase().replace(/[\s\-_]/g, '');
}

export function isSameBillNumber(billA: string, billB: string): boolean {
  if (!billA || !billB) return false;
  const rawA = billA.trim().toUpperCase();
  const rawB = billB.trim().toUpperCase();
  if (!rawA || !rawB) return false;
  if (rawA === rawB) return true;

  const cleanA = normalizeBillCode(rawA);
  const cleanB = normalizeBillCode(rawB);
  if (cleanA === cleanB) return true;

  const stripSSA = cleanA.replace(/^SS/, '');
  const stripSSB = cleanB.replace(/^SS/, '');
  if (stripSSA && stripSSB && stripSSA.length >= 3 && stripSSA === stripSSB) {
    return true;
  }

  const digitsA = cleanA.replace(/\D/g, '');
  const digitsB = cleanB.replace(/\D/g, '');
  if (digitsA && digitsB && digitsA.length >= 5 && digitsA === digitsB) {
    return true;
  }

  return false;
}

const SERVER_USED_BILLS_CACHE_KEY = 'ss_server_global_used_bills_v1';

interface ServerGlobalUsedBillRecord {
  billNumber: string;
  source: 'scratch_win' | 'bill_to_win' | 'bill_to_points' | 'cash_voucher';
  billAmount?: number;
  redeemedAt?: string;
  customerPhone?: string;
  customerName?: string;
}

function getServerGlobalUsedBills(): ServerGlobalUsedBillRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SERVER_USED_BILLS_CACHE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveServerGlobalUsedBill(record: ServerGlobalUsedBillRecord): void {
  if (typeof window === 'undefined' || !record.billNumber) return;
  try {
    const list = getServerGlobalUsedBills();
    const exists = list.some((item) => isSameBillNumber(item.billNumber, record.billNumber));
    if (!exists) {
      list.unshift(record);
      localStorage.setItem(SERVER_USED_BILLS_CACHE_KEY, JSON.stringify(list));
    }
  } catch {}
}

export function isBillAlreadyRedeemed(billNumber: string): RedeemedBill | null {
  if (!billNumber || !billNumber.trim()) return null;
  const rawInput = billNumber.trim().toUpperCase();

  // 1. Check Scratch & Win redeemed bills
  const scratchBills = getRedeemedBills();
  const foundScratch = scratchBills.find((b) => isSameBillNumber(b.billNumber, rawInput));
  if (foundScratch) return foundScratch;

  // 2. Check Bill to Win entries (1 bill = 1 time across Scratch Card & Bill to Win)
  const btwEntries = getBuildToWinEntries();
  const foundBtw = btwEntries.find((e) => e.billNumber && isSameBillNumber(e.billNumber, rawInput));
  if (foundBtw) {
    return {
      billNumber: foundBtw.billNumber,
      billAmount: foundBtw.originalBillAmount ?? foundBtw.billAmount,
      redeemedAt: foundBtw.submittedAt,
      claimed: true,
      customerPhone: foundBtw.customerPhone,
      customerName: foundBtw.customerName,
      prize: {
        id: 'bill-to-win-used',
        name: 'Bill to Win (50% Credit)',
        category: 'Bill to Win',
        description: `பில் எண் #${foundBtw.billNumber} ஏற்கனவே Bill to Win-ல் பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`,
        tag: 'Bill to Win',
        minAmount: 0,
        maxAmount: 999999,
        iconName: 'Trophy'
      }
    };
  }

  // 3. Check Option 4: Bills converted to SS Coins
  const earnedBills = getEarnedBills();
  const foundEarned = earnedBills.find((eb) => isSameBillNumber(eb.billNumber, rawInput));
  if (foundEarned) {
    return {
      billNumber: foundEarned.billNumber,
      billAmount: foundEarned.billAmount,
      redeemedAt: foundEarned.submittedAt,
      claimed: true,
      customerPhone: foundEarned.customerPhone,
      prize: {
        id: 'earned-bill-to-points',
        name: `${foundEarned.pointsEarned} SS Coins (Bill to Claim Coin)`,
        category: 'Bill to Claim Coin',
        description: `This bill was already used to claim ${foundEarned.pointsEarned} SS Coins. One bill cannot be used in any other option.`,
        tag: 'Bill to Claim Coin',
        minAmount: 100,
        maxAmount: 99999,
        iconName: 'Coins'
      }
    };
  }

  // 4. Check Cash Vouchers that were redeemed with a bill number
  const vouchers = getCashVouchers();
  const foundVoucher = vouchers.find((v) => v.usedBillNumber && isSameBillNumber(v.usedBillNumber, rawInput));
  if (foundVoucher) {
    return {
      billNumber: foundVoucher.usedBillNumber || rawInput,
      billAmount: foundVoucher.cashAmount,
      redeemedAt: foundVoucher.usedAt || foundVoucher.createdAt,
      claimed: true,
      customerPhone: foundVoucher.customerPhone,
      prize: {
        id: 'cash-voucher-used',
        name: `₹${foundVoucher.cashAmount} Cash Voucher`,
        category: 'Cash Discount Voucher',
        description: `This bill was already used with Cash Voucher ${foundVoucher.code}. One bill cannot be reused in any other option.`,
        tag: 'Cash Voucher',
        minAmount: 0,
        maxAmount: 99999,
        iconName: 'Receipt'
      }
    };
  }

  // 5. Check server-synced global used bills cache (cross-device enforcement)
  const serverCache = getServerGlobalUsedBills();
  const foundServer = serverCache.find((s) => isSameBillNumber(s.billNumber, rawInput));
  if (foundServer) {
    const label =
      foundServer.source === 'bill_to_win'
        ? 'Bill to Win'
        : foundServer.source === 'bill_to_points'
          ? 'Bill to Claim Coin'
          : foundServer.source === 'cash_voucher'
            ? 'Cash Voucher'
            : 'Scratch Card';
    return {
      billNumber: foundServer.billNumber,
      billAmount: foundServer.billAmount || 0,
      redeemedAt: foundServer.redeemedAt || new Date().toISOString(),
      claimed: true,
      customerPhone: foundServer.customerPhone,
      customerName: foundServer.customerName,
      prize: {
        id: `${foundServer.source}-used`,
        name: label,
        category: label,
        description: `பில் எண் #${foundServer.billNumber} ஏற்கனவே ${label}-ல் பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`,
        tag: label,
        minAmount: 0,
        maxAmount: 999999,
        iconName: 'Receipt'
      }
    };
  }

  return null;
}

/**
 * Checks whether a bill number has been used anywhere in ANY option of SS Super Market.
 * Strictly enforces: 1 Bill = 1 Time Use across Scratch Card, Bill to Win, Bill to Claim Coin, and Cash Vouchers.
 */
export function checkBillStatusAnywhere(billNumber: string): {
  isUsed: boolean;
  usedIn?: 'scratch_win' | 'bill_to_win' | 'bill_to_points' | 'cash_voucher';
  message?: string;
  details?: {
    billNumber: string;
    usedDate: string;
    description: string;
  };
} {
  if (!billNumber || !billNumber.trim()) {
    return { isUsed: false };
  }

  const rawInput = billNumber.trim().toUpperCase();

  // 1. Scratch & Win
  const scratchBills = getRedeemedBills();
  const foundScratch = scratchBills.find((b) => isSameBillNumber(b.billNumber, rawInput));
  if (foundScratch) {
    const dt = new Date(foundScratch.redeemedAt).toLocaleDateString();
    return {
      isUsed: true,
      usedIn: 'scratch_win',
      message: `பில் எண் #${foundScratch.billNumber} ஏற்கனவே Scratch Card-ல் (${foundScratch.prize.name}) ${dt} அன்று பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும் — மற்ற ஆப்ஷன்களில் பயன்படுத்த முடியாது.`,
      details: {
        billNumber: foundScratch.billNumber,
        usedDate: foundScratch.redeemedAt,
        description: `Scratch Card Gift: ${foundScratch.prize.name}`
      }
    };
  }

  // 2. Bill to Win
  const btwEntries = getBuildToWinEntries();
  const foundBtw = btwEntries.find((e) => e.billNumber && isSameBillNumber(e.billNumber, rawInput));
  if (foundBtw) {
    const dt = new Date(foundBtw.submittedAt).toLocaleDateString();
    return {
      isUsed: true,
      usedIn: 'bill_to_win',
      message: `பில் எண் #${foundBtw.billNumber} ஏற்கனவே Bill to Win-ல் (₹${foundBtw.billAmount} credited) ${dt} அன்று பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும் — Scratch Card-ல் பயன்படுத்த முடியாது.`,
      details: {
        billNumber: foundBtw.billNumber,
        usedDate: foundBtw.submittedAt,
        description: `Bill to Win: +₹${foundBtw.billAmount} Credited`
      }
    };
  }

  // 3. Bill to Claim Coin
  const earnedBills = getEarnedBills();
  const foundEarned = earnedBills.find((eb) => isSameBillNumber(eb.billNumber, rawInput));
  if (foundEarned) {
    const dt = new Date(foundEarned.submittedAt).toLocaleDateString();
    return {
      isUsed: true,
      usedIn: 'bill_to_points',
      message: `பில் எண் #${foundEarned.billNumber} ஏற்கனவே Bill to Claim Coin-ல் (${foundEarned.pointsEarned} SS Coins) ${dt} அன்று பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`,
      details: {
        billNumber: foundEarned.billNumber,
        usedDate: foundEarned.submittedAt,
        description: `Bill to Claim Coin: ${foundEarned.pointsEarned} SS Coins Added`
      }
    };
  }

  // 4. Cash Voucher
  const vouchers = getCashVouchers();
  const foundVoucher = vouchers.find((v) => v.usedBillNumber && isSameBillNumber(v.usedBillNumber, rawInput));
  if (foundVoucher) {
    const dt = new Date(foundVoucher.usedAt || foundVoucher.createdAt).toLocaleDateString();
    return {
      isUsed: true,
      usedIn: 'cash_voucher',
      message: `பில் எண் #${foundVoucher.usedBillNumber} ஏற்கனவே Cash Voucher (${foundVoucher.code}) உடன் ${dt} அன்று பயன்படுத்தப்பட்டுவிட்டது!`,
      details: {
        billNumber: foundVoucher.usedBillNumber || rawInput,
        usedDate: foundVoucher.usedAt || foundVoucher.createdAt,
        description: `Cash Voucher ₹${foundVoucher.cashAmount}`
      }
    };
  }

  // 5. Server Global Cache
  const serverCache = getServerGlobalUsedBills();
  const foundServer = serverCache.find((s) => isSameBillNumber(s.billNumber, rawInput));
  if (foundServer) {
    const label =
      foundServer.source === 'bill_to_win'
        ? 'Bill to Win'
        : foundServer.source === 'bill_to_points'
          ? 'Bill to Claim Coin'
          : foundServer.source === 'cash_voucher'
            ? 'Cash Voucher'
            : 'Scratch Card';
    return {
      isUsed: true,
      usedIn: foundServer.source,
      message: `பில் எண் #${foundServer.billNumber} ஏற்கனவே ${label}-ல் பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`,
      details: {
        billNumber: foundServer.billNumber,
        usedDate: foundServer.redeemedAt || new Date().toISOString(),
        description: label
      }
    };
  }

  return { isUsed: false };
}

/**
 * Checks the server database directly to prevent cross-device / cross-browser bill reuse.
 */
export async function verifyBillNotUsedOnServer(billNumber: string): Promise<{
  isUsed: boolean;
  source?: string;
  message?: string;
}> {
  const clean = (billNumber || '').trim().toUpperCase();
  if (!clean || clean.length < 3) return { isUsed: false };

  const localCheck = checkBillStatusAnywhere(clean);
  if (localCheck.isUsed) {
    return {
      isUsed: true,
      source: localCheck.usedIn,
      message: localCheck.message
    };
  }

  if (typeof window === 'undefined') return { isUsed: false };
  try {
    const res = await fetch(`/api/bills/check-redeemed?billNumber=${encodeURIComponent(clean)}`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.isRedeemed) {
        const src = (data.source || 'scratch_win') as ServerGlobalUsedBillRecord['source'];
        saveServerGlobalUsedBill({
          billNumber: data.details?.billNumber || clean,
          source: src,
          billAmount: data.details?.billAmount,
          redeemedAt: data.details?.redeemedAt,
          customerPhone: data.details?.customerPhone,
          customerName: data.details?.customerName
        });
        return {
          isUsed: true,
          source: src,
          message: data.tamilMessage || data.message
        };
      }
    }
  } catch {}
  return { isUsed: false };
}

export function getCustomerNameForPhone(phone?: string): string {
  if (!phone) return '';
  const clean = phone.replace(/[^0-9]/g, '');
  const acc = getCustomerAccounts().find((a) => a.whatsappNumber === clean);
  if (acc?.name && acc.name.trim()) return acc.name.trim();
  return '';
}

export function saveRedeemedBill(redeemed: RedeemedBill): void {
  const bills = getRedeemedBills();
  const normalizedKey = normalizeBillCode(redeemed.billNumber);
  const digitsKey = normalizedKey.replace(/\D/g, '');

  const filtered = bills.filter((b) => {
    const existingNorm = normalizeBillCode(b.billNumber);
    if (existingNorm === normalizedKey) return false;
    const existingDigits = existingNorm.replace(/\D/g, '');
    if (digitsKey.length >= 5 && existingDigits === digitsKey) return false;
    return true;
  });

  // If customerName not provided but customerPhone exists, attempt auto-resolution
  if (!redeemed.customerName && redeemed.customerPhone) {
    const resolvedName = getCustomerNameForPhone(redeemed.customerPhone);
    if (resolvedName) {
      redeemed.customerName = resolvedName;
    }
  }

  filtered.unshift(redeemed);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));

  // Sync with server backend for 1-bill-1-time cross-device enforcement
  if (typeof window !== 'undefined') {
    fetch('/api/bills/record-redeemed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...redeemed, source: 'scratch_win' })
    }).catch(() => {});
  }

  // Update prize quota tracking permanently
  if (redeemed.prize?.id) {
    try {
      recordPrizeWin(redeemed.prize.id);
    } catch {}
  }
}

export async function syncRedeemedBillsWithServer(): Promise<RedeemedBill[]> {
  if (typeof window === 'undefined') return getRedeemedBills();
  try {
    const res = await fetch('/api/bills/list-redeemed');
    if (res.ok) {
      const serverBills: any[] = await res.json();
      if (Array.isArray(serverBills) && serverBills.length > 0) {
        const localBills = getRedeemedBills();
        const merged = [...localBills];
        for (const sb of serverBills) {
          if (!sb || !sb.billNumber) continue;
          const src = sb.source || 'scratch_win';
          if (src === 'scratch_win') {
            if (!merged.some((m) => isSameBillNumber(m.billNumber, sb.billNumber))) {
              merged.push(sb);
            }
          } else {
            saveServerGlobalUsedBill({
              billNumber: sb.billNumber,
              source: src,
              billAmount: sb.billAmount,
              redeemedAt: sb.redeemedAt,
              customerPhone: sb.customerPhone,
              customerName: sb.customerName
            });
          }
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      }
    }
  } catch {}
  return getRedeemedBills();
}

if (typeof window !== 'undefined') {
  syncRedeemedBillsWithServer().catch(() => {});
}

export const recordRedeemedBill = saveRedeemedBill;

export function updateRedeemedBillCustomerName(billNumber: string, customerName: string): void {
  const bills = getRedeemedBills();
  const normalized = billNumber.trim().toUpperCase();
  const updated = bills.map((b) => {
    if (b.billNumber.trim().toUpperCase() === normalized) {
      return { ...b, customerName: customerName.trim() };
    }
    return b;
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function updateRedeemedBillClaimStatus(billNumber: string, claimed: boolean): void {
  const bills = getRedeemedBills();
  const normalized = billNumber.trim().toUpperCase();
  const updated = bills.map((b) => {
    if (b.billNumber.trim().toUpperCase() === normalized) {
      return { ...b, claimed };
    }
    return b;
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function deleteRedeemedBill(billNumber: string): void {
  const bills = getRedeemedBills();
  const normalized = billNumber.trim().toUpperCase();
  const updated = bills.filter((b) => b.billNumber.trim().toUpperCase() !== normalized);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function clearRedeemedBills(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export interface WhatsAppSubscriber {
  phone: string;
  date: string;
  billNumber?: string;
  prize?: string;
}

export function getWhatsAppSubscribers(): WhatsAppSubscriber[] {
  try {
    const raw = localStorage.getItem(SUBSCRIBERS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveWhatsAppSubscriber(sub: WhatsAppSubscriber): void {
  try {
    const subscribers = getWhatsAppSubscribers();
    const existingIndex = subscribers.findIndex((s) => s.phone === sub.phone);
    if (existingIndex >= 0) {
      subscribers[existingIndex] = { ...subscribers[existingIndex], ...sub };
    } else {
      subscribers.unshift(sub);
    }
    localStorage.setItem(SUBSCRIBERS_KEY, JSON.stringify(subscribers));
  } catch {
    // ignore
  }
}

export function deleteWhatsAppSubscriber(phone: string): void {
  try {
    const subscribers = getWhatsAppSubscribers();
    const updated = subscribers.filter((s) => s.phone !== phone);
    localStorage.setItem(SUBSCRIBERS_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

export function exportBillsToCSV(bills: RedeemedBill[]): void {
  if (bills.length === 0) return;

  const headers = ['Bill Number', 'Customer WhatsApp', 'Bill Amount (INR)', 'Prize Name', 'Prize Tier', 'Redeemed At', 'Claim Status'];
  const rows = bills.map((b) => [
    `"${b.billNumber}"`,
    `"${b.customerPhone || 'N/A'}"`,
    b.billAmount,
    `"${b.prize.name.replace(/"/g, '""')}"`,
    `"${b.prize.tag.replace(/"/g, '""')}"`,
    `"${new Date(b.redeemedAt).toLocaleString()}"`,
    b.claimed ? '"Claimed / Handed Over"' : '"Pending Collection"'
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `ss_supermarket_scratch_bills_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportSubscribersToCSV(subs: WhatsAppSubscriber[]): void {
  if (subs.length === 0) return;

  const headers = ['Phone Number', 'Subscribed At', 'Related Bill', 'Prize Won'];
  const rows = subs.map((s) => [
    `"${s.phone}"`,
    `"${new Date(s.date).toLocaleString()}"`,
    s.billNumber ? `"${s.billNumber}"` : '""',
    s.prize ? `"${s.prize}"` : '""'
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `ss_supermarket_whatsapp_subscribers_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// --------------------------------------------------------------------------
// CUSTOMER ACCOUNT MANAGEMENT (USERNAME: WHATSAPP NUMBER, PASSWORD: LAST 4 DIGITS)
// --------------------------------------------------------------------------
// CUSTOMER ACCOUNT MANAGEMENT (MAIN ACCOUNT: NAWAZ 7299399199)
// --------------------------------------------------------------------------

export const ADMIN_MASTER_PHONE = '7299399199';
export const ADMIN_MASTER_PASSWORD = 'Nawaz';
export const ADMIN_INITIAL_SS_COINS = 50000;
const ADMIN_WALLET_50K_SEEDED_AT_KEY = 'ss_admin_wallet_50k_seeded_at_v1';

export function isAdminMasterPhone(phone?: string | null): boolean {
  return (phone || '').replace(/[^0-9]/g, '').slice(-10) === ADMIN_MASTER_PHONE;
}

export function verifyAdminMasterPassword(password?: string | null): boolean {
  return (password || '').trim() === ADMIN_MASTER_PASSWORD;
}

function applyAdminWalletMinimumOnLogin(account: CustomerAccount): {
  account: CustomerAccount;
  credited: number;
} {
  if (!isAdminMasterPhone(account.whatsappNumber)) {
    return { account, credited: 0 };
  }
  const currentPts = Math.max(0, Math.floor(Number(account.points) || 0));
  const needsNameUpdate =
    !account.name ||
    account.name === 'SS Store Member' ||
    account.name.startsWith('Customer ') ||
    account.name.startsWith('Member ');
  const nextName = needsNameUpdate ? 'Nawaz (Admin)' : account.name;

  if (currentPts < ADMIN_INITIAL_SS_COINS) {
    const diff = ADMIN_INITIAL_SS_COINS - currentPts;
    const nowIso = new Date().toISOString();
    try {
      localStorage.setItem(ADMIN_WALLET_50K_SEEDED_AT_KEY, nowIso);
    } catch {
      // ignore
    }
    const updated: CustomerAccount = {
      ...account,
      name: nextName,
      points: ADMIN_INITIAL_SS_COINS,
      status: 'active',
      lastLoginAt: nowIso
    };
    addWalletTransaction({
      id: `txn-admin-50k-${Date.now()}`,
      customerPhone: ADMIN_MASTER_PHONE,
      type: 'earn',
      points: diff,
      cashEquivalent: (diff / 1000) * 100,
      description: 'Admin Master Wallet balance credited to 50,000 SS Coins',
      date: nowIso
    });
    return { account: updated, credited: diff };
  }

  return {
    account: {
      ...account,
      name: nextName,
      status: 'active'
    },
    credited: 0
  };
}

export const PRIMARY_MAIN_CUSTOMER: CustomerAccount = {
  whatsappNumber: ADMIN_MASTER_PHONE,
  password: ADMIN_MASTER_PASSWORD,
  name: 'Nawaz (Admin)',
  points: ADMIN_INITIAL_SS_COINS,
  createdAt: '2026-01-01T00:00:00.000Z',
  lastLoginAt: new Date().toISOString(),
  status: 'active'
};

export function getCustomerAccounts(): CustomerAccount[] {
  try {
    const raw = localStorage.getItem(CUSTOMERS_KEY);
    if (!raw) {
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify([PRIMARY_MAIN_CUSTOMER]));
      return [PRIMARY_MAIN_CUSTOMER];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Strictly deduplicate customer accounts by 10-digit phone number
      const byPhone = new Map<string, CustomerAccount>();
      parsed.forEach((acc: CustomerAccount) => {
        if (!acc || !acc.whatsappNumber) return;
        const phone = normalizePhone10(acc.whatsappNumber) || acc.whatsappNumber.replace(/\D/g, '');
        if (!phone) return;
        const existing = byPhone.get(phone);
        if (!existing) {
          byPhone.set(phone, { ...acc, whatsappNumber: phone });
        } else {
          const existingTs = new Date(existing.lastLoginAt || existing.createdAt || 0).getTime();
          const incomingTs = new Date(acc.lastLoginAt || acc.createdAt || 0).getTime();
          const newer = incomingTs >= existingTs ? acc : existing;
          const older = incomingTs >= existingTs ? existing : acc;
          byPhone.set(phone, {
            ...older,
            ...newer,
            whatsappNumber: phone,
            points: Math.max(Number(existing.points || 0), Number(acc.points || 0)),
            notificationsSubscribed: Boolean(existing.notificationsSubscribed || acc.notificationsSubscribed)
          });
        }
      });
      return Array.from(byPhone.values());
    }
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify([PRIMARY_MAIN_CUSTOMER]));
    return [PRIMARY_MAIN_CUSTOMER];
  } catch {
    return [PRIMARY_MAIN_CUSTOMER];
  }
}

export function saveCustomerAccount(account: CustomerAccount, skipCloudSync: boolean = false): void {
  try {
    const accounts = getCustomerAccounts();
    const index = accounts.findIndex((a) => a.whatsappNumber === account.whatsappNumber);
    if (index >= 0) {
      accounts[index] = account;
    } else {
      accounts.unshift(account);
    }
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(accounts));
    if (!skipCloudSync && account.whatsappNumber) {
      syncCustomerWalletToFirestore({
        phone: account.whatsappNumber,
        name: account.name,
        points: account.points || 0,
        status: account.status
      }).catch(() => {});
    }
  } catch {
    // ignore
  }
}

export function getCurrentCustomer(): CustomerAccount | null {
  try {
    const raw = localStorage.getItem(CURRENT_CUSTOMER_KEY);
    if (raw) return JSON.parse(raw);
    const accounts = getCustomerAccounts();
    const primary = accounts.find((a) => a.whatsappNumber === '7299399199') || accounts[0] || PRIMARY_MAIN_CUSTOMER;
    setCurrentCustomer(primary);
    return primary;
  } catch {
    return PRIMARY_MAIN_CUSTOMER;
  }
}

export function setCurrentCustomer(account: CustomerAccount | null): void {
  try {
    if (account) {
      localStorage.setItem(CURRENT_CUSTOMER_KEY, JSON.stringify(account));
    } else {
      localStorage.removeItem(CURRENT_CUSTOMER_KEY);
    }
  } catch {
    // ignore
  }
}

export function clearCurrentCustomer(): void {
  setCurrentCustomer(null);
}


export function createCustomerAccount(
  phoneInput: string,
  passwordInput: string,
  name?: string
): { success: boolean; account?: CustomerAccount; error?: string } {
  const cleanPhone = phoneInput.replace(/[^0-9]/g, '');
  if (cleanPhone.length !== 10) {
    return { success: false, error: 'Please enter a valid 10-digit WhatsApp number' };
  }

  // Strictly protect master admin phone 7299399199 with its dedicated password
  if (isAdminMasterPhone(cleanPhone) && !verifyAdminMasterPassword(passwordInput)) {
    return {
      success: false,
      error: 'தவறான பாஸ்வேர்டு! இந்த எண்ணுக்கு சரியான பாஸ்வேர்டை உள்ளிடவும் (Invalid password for this number).'
    };
  }

  const chosenPassword = isAdminMasterPhone(cleanPhone)
    ? ADMIN_MASTER_PASSWORD
    : passwordInput.trim() || cleanPhone.slice(-4);
  if (chosenPassword.length < 3) {
    return { success: false, error: 'Password must be at least 3 characters long' };
  }

  const existing = getCustomerAccounts().find((a) => a.whatsappNumber === cleanPhone);

  if (existing) {
    // Account exists already
    existing.lastLoginAt = new Date().toISOString();
    if (isAdminMasterPhone(cleanPhone)) {
      existing.password = ADMIN_MASTER_PASSWORD;
    } else if (passwordInput.trim()) {
      existing.password = chosenPassword;
    }
    if (name && !existing.name) existing.name = name.trim();
    const boosted = applyAdminWalletMinimumOnLogin(existing).account;
    saveCustomerAccount(boosted);
    setCurrentCustomer(boosted);
    return { success: true, account: boosted };
  }

  const isMasterAdmin = isAdminMasterPhone(cleanPhone);
  const initialPoints = isMasterAdmin ? ADMIN_INITIAL_SS_COINS : 50;
  const newAccount: CustomerAccount = {
    whatsappNumber: cleanPhone,
    password: chosenPassword,
    name: name?.trim() || (isMasterAdmin ? 'Nawaz (Admin)' : `Customer ${cleanPhone.slice(0, 4)}`),
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    points: initialPoints, // Welcome gift points (50,000 for Master Admin)
    status: 'active'
  };

  if (isMasterAdmin) {
    try {
      localStorage.setItem(ADMIN_WALLET_50K_SEEDED_AT_KEY, newAccount.createdAt);
    } catch {
      // ignore
    }
  }

  // Rule: "Customer new ah account open panunathum sample orders edhuvum vara kudathuu"
  // Ensure fresh new accounts have 0 sample/demo orders in localStorage
  try {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem('ss_shop_orders_list');
      if (raw) {
        const orders = JSON.parse(raw);
        const cleaned = orders.filter((o: any) => {
          const isThisPhone = o.customerPhone && o.customerPhone.replace(/[^0-9]/g, '') === cleanPhone;
          const isDemo = o.id && (o.id.includes('DEMO') || o.id === 'SS-ORD-98241' || o.id === 'SS-ORD-87150' || o.id === 'SS-ORD-76210');
          return !isThisPhone && !isDemo;
        });
        localStorage.setItem('ss_shop_orders_list', JSON.stringify(cleaned));
      }
    }
  } catch {}

  saveCustomerAccount(newAccount);
  setCurrentCustomer(newAccount);
  return { success: true, account: newAccount };
}

export function verifyCustomerLogin(
  phoneInput: string,
  passwordInput: string
): { success: boolean; account?: CustomerAccount; error?: string } {
  const cleanPhone = phoneInput.replace(/[^0-9]/g, '');
  const cleanPassword = passwordInput.trim();

  if (cleanPhone.length !== 10) {
    return { success: false, error: 'Please enter a valid 10-digit WhatsApp number' };
  }

  const accounts = getCustomerAccounts();
  const existing = accounts.find((a) => a.whatsappNumber === cleanPhone);
  const expectedLast4 = cleanPhone.slice(-4);

  if (!existing) {
    return {
      success: false,
      error: 'Account not found. Please click "Create Account" or verify your WhatsApp number.'
    };
  }

  if (existing.status === 'blocked') {
    return {
      success: false,
      error: 'This account has been suspended. Please contact store care at sscare@sssmart.in'
    };
  }

  // Master admin phone 7299399199 strictly requires its dedicated password (no last-4 fallback)
  if (isAdminMasterPhone(cleanPhone)) {
    if (!verifyAdminMasterPassword(cleanPassword)) {
      return {
        success: false,
        error: 'தவறான பாஸ்வேர்டு! சரியான பாஸ்வேர்டை உள்ளிடவும் (Incorrect password).'
      };
    }
  } else if (cleanPassword !== existing.password && cleanPassword !== expectedLast4) {
    // Check custom password or fallback to last 4 digits
    return {
      success: false,
      error: 'Incorrect password. If you forgot your password, click "Forgot Password?" below.'
    };
  }

  existing.lastLoginAt = new Date().toISOString();
  const boosted = applyAdminWalletMinimumOnLogin(existing).account;
  saveCustomerAccount(boosted);
  setCurrentCustomer(boosted);
  return { success: true, account: boosted };
}

/**
 * Direct passwordless login / auto-registration using only 10-digit mobile number.
 * Exception: master admin phone 7299399199 strictly requires its password.
 */
export function loginCustomerWithPhoneOnly(
  phoneInput: string,
  name?: string,
  passwordInput?: string
): { success: boolean; account?: CustomerAccount; isNew?: boolean; requiresPassword?: boolean; error?: string } {
  const cleanPhone = phoneInput.replace(/[^0-9]/g, '');
  if (cleanPhone.length !== 10) {
    return {
      success: false,
      error: 'சரியான 10 இலக்க மொபைல் நம்பரை உள்ளிடவும் (Please enter a valid 10-digit mobile number).'
    };
  }

  if (isAdminMasterPhone(cleanPhone)) {
    if (!passwordInput || !passwordInput.trim()) {
      return {
        success: false,
        requiresPassword: true,
        error: 'இந்த எண்ணுக்கு பாஸ்வேர்டு அவசியம் (Password is required for this number).'
      };
    }
    if (!verifyAdminMasterPassword(passwordInput)) {
      return {
        success: false,
        requiresPassword: true,
        error: 'தவறான பாஸ்வேர்டு! மீண்டும் முயற்சிக்கவும் (Incorrect password).'
      };
    }
  }

  const accounts = getCustomerAccounts();
  const existing = accounts.find((a) => a.whatsappNumber === cleanPhone);

  if (existing) {
    if (existing.status === 'blocked') {
      return {
        success: false,
        error: 'This account has been suspended. Please contact store care at sscare@sssmart.in'
      };
    }
    existing.lastLoginAt = new Date().toISOString();
    if (isAdminMasterPhone(cleanPhone)) {
      existing.password = ADMIN_MASTER_PASSWORD;
    }
    if (name && name.trim() && (!existing.name || existing.name.startsWith('Customer '))) {
      existing.name = name.trim();
    }
    const boosted = applyAdminWalletMinimumOnLogin(existing).account;
    saveCustomerAccount(boosted);
    setCurrentCustomer(boosted);
    return { success: true, account: boosted, isNew: false };
  }

  const res = createCustomerAccount(
    cleanPhone,
    isAdminMasterPhone(cleanPhone) ? ADMIN_MASTER_PASSWORD : cleanPhone.slice(-4),
    name?.trim() || undefined
  );
  return { ...res, isNew: true };
}

// Temporary in-memory OTP store for verification
const OTP_STORE: Record<string, { code: string; expiresAt: number }> = {};

export function requestCustomerOtp(phoneInput: string): { success: boolean; otp?: string; error?: string } {
  const cleanPhone = phoneInput.replace(/[^0-9]/g, '');
  if (cleanPhone.length !== 10) {
    return { success: false, error: 'Enter a valid 10-digit WhatsApp mobile number' };
  }

  // Generate 4-digit numeric OTP
  const code = Math.floor(1000 + Math.random() * 9000).toString();
  OTP_STORE[cleanPhone] = {
    code,
    expiresAt: Date.now() + 10 * 60 * 1000 // 10 minutes
  };

  return { success: true, otp: code };
}

export function verifyCustomerOtp(phoneInput: string, enteredOtp: string): { success: boolean; error?: string } {
  const cleanPhone = phoneInput.replace(/[^0-9]/g, '');
  const cleanCode = enteredOtp.trim();

  const record = OTP_STORE[cleanPhone];
  if (!record) {
    return { success: false, error: 'No OTP requested for this number. Click "Send OTP" first.' };
  }

  if (Date.now() > record.expiresAt) {
    delete OTP_STORE[cleanPhone];
    return { success: false, error: 'OTP has expired. Please request a new OTP.' };
  }

  if (record.code !== cleanCode) {
    return { success: false, error: 'Incorrect OTP. Please enter the valid 4-digit code.' };
  }

  // OTP verified - clear it
  delete OTP_STORE[cleanPhone];
  return { success: true };
}

export function verifyForgotPasswordByBill(
  phoneInput: string,
  billNumberInput: string
): { success: boolean; error?: string } {
  const cleanPhone = phoneInput.replace(/[^0-9]/g, '');
  const cleanBill = billNumberInput.trim().toUpperCase();

  if (cleanPhone.length !== 10) {
    return { success: false, error: 'Enter a valid 10-digit mobile number' };
  }
  if (!cleanBill) {
    return { success: false, error: 'Please enter your last purchased bill number' };
  }

  const redeemedBills = getRedeemedBills();
  // Check if this bill was redeemed by this phone or matches
  const matchedBill = redeemedBills.find(
    (b) =>
      b.billNumber.toUpperCase() === cleanBill &&
      (!b.customerPhone || b.customerPhone === cleanPhone)
  );

  if (!matchedBill) {
    // Also check if any bill exists for this phone
    const hasAnyBillForPhone = redeemedBills.some((b) => b.customerPhone === cleanPhone);
    if (!hasAnyBillForPhone) {
      // If customer has no bills registered yet, guide them to use OTP method
      return {
        success: false,
        error: 'No bill found matching this number. Please use the Instant OTP verification option.'
      };
    }
    return {
      success: false,
      error: 'Bill number does not match records for this phone. Please check your printed receipt or use OTP.'
    };
  }

  return { success: true };
}

export function resetCustomerPassword(
  phoneInput: string,
  newPasswordInput: string
): { success: boolean; account?: CustomerAccount; error?: string } {
  const cleanPhone = phoneInput.replace(/[^0-9]/g, '');
  const newPass = newPasswordInput.trim();

  if (newPass.length < 3) {
    return { success: false, error: 'Password must be at least 3 characters long' };
  }

  const accounts = getCustomerAccounts();
  const existing = accounts.find((a) => a.whatsappNumber === cleanPhone);

  if (!existing) {
    // If account doesn't exist, create it with this password
    return createCustomerAccount(cleanPhone, newPass);
  }

  existing.password = newPass;
  existing.lastLoginAt = new Date().toISOString();
  saveCustomerAccount(existing);
  setCurrentCustomer(existing);
  return { success: true, account: existing };
}

export function updateCustomerProfile(
  phoneInput: string,
  updates: Partial<CustomerAccount>
): { success: boolean; account?: CustomerAccount; error?: string } {
  const cleanPhone = phoneInput.replace(/[^0-9]/g, '');
  const accounts = getCustomerAccounts();
  const existing = accounts.find((a) => a.whatsappNumber === cleanPhone);

  if (!existing) {
    return { success: false, error: 'Customer account not found' };
  }

  if (updates.name !== undefined) existing.name = updates.name.trim();
  if (updates.profilePhoto !== undefined) existing.profilePhoto = updates.profilePhoto;
  if (updates.email !== undefined) existing.email = updates.email.trim();
  if (updates.address !== undefined) existing.address = updates.address.trim();
  if (updates.area !== undefined) existing.area = updates.area.trim();
  if (updates.city !== undefined) existing.city = updates.city.trim();
  if (updates.pincode !== undefined) existing.pincode = updates.pincode.trim();
  if (updates.password !== undefined && updates.password.trim()) {
    if (updates.password.trim().length < 3) {
      return { success: false, error: 'Password must be at least 3 characters' };
    }
    existing.password = updates.password.trim();
  }

  saveCustomerAccount(existing);
  setCurrentCustomer(existing);
  return { success: true, account: existing };
}

export function deleteCustomerAccount(whatsappNumber: string): void {
  try {
    const accounts = getCustomerAccounts();
    const updated = accounts.filter((a) => a.whatsappNumber !== whatsappNumber);
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(updated));

    const current = getCurrentCustomer();
    if (current && current.whatsappNumber === whatsappNumber) {
      setCurrentCustomer(null);
    }
  } catch {
    // ignore
  }
}

export function exportCustomersToCSV(customers: CustomerAccount[]): void {
  if (customers.length === 0) return;

  const headers = ['WhatsApp Username', 'Password', 'Name', 'Email', 'Delivery Address', 'Area', 'Pincode', 'SS Coins', 'Joined Date', 'Last Active', 'Status'];
  const rows = customers.map((c) => [
    `"${c.whatsappNumber}"`,
    `"${c.password}"`,
    `"${(c.name || '').replace(/"/g, '""')}"`,
    `"${(c.email || '').replace(/"/g, '""')}"`,
    `"${(c.address || '').replace(/"/g, '""')}"`,
    `"${(c.area || '').replace(/"/g, '""')}"`,
    `"${(c.pincode || '').replace(/"/g, '""')}"`,
    c.points || 0,
    `"${new Date(c.createdAt).toLocaleString()}"`,
    `"${new Date(c.lastLoginAt).toLocaleString()}"`,
    `"${c.status}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `ss_supermarket_customer_accounts_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ---------------------------------------------------------------------------
// CUSTOMER WALLET & CASH VOUCHERS ENGINE (1000 SS Coins = ₹100 Cash)
// ---------------------------------------------------------------------------

export function getCashVouchers(phone?: string): CashVoucher[] {
  try {
    const raw = localStorage.getItem(CASH_VOUCHERS_KEY);
    if (!raw) return [];
    const vouchers: CashVoucher[] = JSON.parse(raw);
    if (!phone) return vouchers;
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    return vouchers.filter((v) => v.customerPhone === cleanPhone);
  } catch {
    return [];
  }
}

export function saveCashVoucher(voucher: CashVoucher): void {
  try {
    const vouchers = getCashVouchers();
    const index = vouchers.findIndex((v) => v.code.toUpperCase() === voucher.code.toUpperCase());
    if (index >= 0) {
      vouchers[index] = voucher;
    } else {
      vouchers.unshift(voucher);
    }
    localStorage.setItem(CASH_VOUCHERS_KEY, JSON.stringify(vouchers));
  } catch {
    // ignore
  }
}

export function getWalletTransactions(phone?: string): WalletTransaction[] {
  try {
    const raw = localStorage.getItem(WALLET_TXNS_KEY);
    if (!raw) return [];
    const txns: WalletTransaction[] = JSON.parse(raw);
    if (!phone) return txns;
    const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
    return txns.filter((t) => t.customerPhone.replace(/[^0-9]/g, '').slice(-10) === cleanPhone);
  } catch {
    return [];
  }
}

export function addWalletTransaction(txn: WalletTransaction): void {
  try {
    const txns = getWalletTransactions();
    const existingIdx = txns.findIndex(
      (t) =>
        t.id === txn.id ||
        (txn.transferId &&
          t.transferId === txn.transferId &&
          t.customerPhone.replace(/[^0-9]/g, '').slice(-10) ===
            txn.customerPhone.replace(/[^0-9]/g, '').slice(-10))
    );
    if (existingIdx >= 0) {
      txns[existingIdx] = { ...txns[existingIdx], ...txn };
    } else {
      txns.unshift(txn);
    }
    localStorage.setItem(WALLET_TXNS_KEY, JSON.stringify(txns.slice(0, 300)));
  } catch {
    // ignore
  }
}

export function getCoinTransfers(phone?: string): CoinTransferRecord[] {
  try {
    const raw = localStorage.getItem(COIN_TRANSFERS_KEY);
    if (!raw) return [];
    const list: CoinTransferRecord[] = JSON.parse(raw);
    const sorted = [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (!phone) return sorted;
    const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
    return sorted.filter(
      (t) =>
        t.fromPhone.replace(/[^0-9]/g, '').slice(-10) === cleanPhone ||
        t.toPhone.replace(/[^0-9]/g, '').slice(-10) === cleanPhone
    );
  } catch {
    return [];
  }
}

function saveCoinTransferRecord(record: CoinTransferRecord): void {
  try {
    const all = getCoinTransfers();
    const idx = all.findIndex((item) => item.id === record.id);
    if (idx >= 0) {
      all[idx] = record;
    } else {
      all.unshift(record);
    }
    localStorage.setItem(COIN_TRANSFERS_KEY, JSON.stringify(all.slice(0, 300)));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ss_coin_transfers_updated', { detail: record }));
    }
  } catch {
    // ignore
  }
}

export async function fetchMemberDirectoryLookup(phoneInput: string): Promise<{
  found: boolean;
  phone: string;
  name: string;
  source: 'local' | 'cloud' | 'new';
}> {
  const cleanPhone = (phoneInput || '').replace(/[^0-9]/g, '').slice(-10);
  if (cleanPhone.length !== 10) {
    return { found: false, phone: cleanPhone, name: '', source: 'new' };
  }

  const local = getCustomerAccounts().find(
    (a) => a.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanPhone
  );
  if (local && local.name && !local.name.startsWith('Member ') && !local.name.startsWith('Customer ')) {
    return { found: true, phone: cleanPhone, name: local.name, source: 'local' };
  }

  const remote = await fetchRemoteCustomerWallet(cleanPhone);
  if (remote) {
    return {
      found: true,
      phone: cleanPhone,
      name: remote.name || local?.name || `Member ${cleanPhone.slice(-4)}`,
      source: 'cloud'
    };
  }

  if (local) {
    return {
      found: true,
      phone: cleanPhone,
      name: local.name || `Member ${cleanPhone.slice(-4)}`,
      source: 'local'
    };
  }

  return {
    found: false,
    phone: cleanPhone,
    name: `Member ${cleanPhone.slice(-4)}`,
    source: 'new'
  };
}

export function startCustomerTransferCloudSync(
  phoneInput: string,
  onAccountUpdated?: (account: CustomerAccount) => void
): () => void {
  const cleanPhone = (phoneInput || '').replace(/[^0-9]/g, '').slice(-10);
  if (cleanPhone.length !== 10) return () => {};

  let isStopped = false;

  // Ensure wallet exists in cloud if never synced before, OR push admin 50k balance if remote is older/lower
  fetchRemoteCustomerWallet(cleanPhone)
    .then((remote) => {
      if (isStopped) return;
      const local = findCustomerAccountMutable(cleanPhone);
      if (!local) return;
      let seededAt = '';
      try {
        seededAt = localStorage.getItem(ADMIN_WALLET_50K_SEEDED_AT_KEY) || '';
      } catch {
        seededAt = '';
      }
      const needsAdminCloudUpgrade =
        isAdminMasterPhone(cleanPhone) &&
        (local.points || 0) >= ADMIN_INITIAL_SS_COINS &&
        (!remote ||
          (remote.points < ADMIN_INITIAL_SS_COINS && (!remote.updatedAt || (seededAt && remote.updatedAt < seededAt))));
      if (!remote || needsAdminCloudUpgrade) {
        syncCustomerWalletToFirestore({
          phone: cleanPhone,
          name: local.name,
          points: local.points || 0,
          status: local.status
        }).catch(() => {});
      }
    })
    .catch(() => {});

  return initCustomerWalletAndTransferSync(cleanPhone, {
    onRemoteWallet: (remoteWallet) => {
      if (isStopped) return;
      const local = findCustomerAccountMutable(cleanPhone);
      if (!local) return;

      const remotePoints = Math.max(0, Math.floor(Number(remoteWallet.points) || 0));

      // Guard against stale remote wallet snapshots (< 50,000) clobbering freshly initialized admin 50k wallet
      if (isAdminMasterPhone(cleanPhone) && remotePoints < ADMIN_INITIAL_SS_COINS) {
        let seededAt = '';
        try {
          seededAt = localStorage.getItem(ADMIN_WALLET_50K_SEEDED_AT_KEY) || '';
        } catch {
          seededAt = '';
        }
        if (seededAt && (!remoteWallet.updatedAt || remoteWallet.updatedAt < seededAt)) {
          return;
        }
      }
      const nextName =
        remoteWallet.name &&
        (!local.name || local.name.startsWith('Member ') || local.name.startsWith('Customer '))
          ? remoteWallet.name
          : local.name;

      if (remotePoints !== (local.points || 0) || nextName !== local.name) {
        const merged: CustomerAccount = {
          ...local,
          name: nextName,
          points: remotePoints
        };
        saveCustomerAccount(merged, true);
        const active = getCurrentCustomer();
        if (active && active.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanPhone) {
          setCurrentCustomer(merged);
        }
        if (onAccountUpdated) onAccountUpdated(merged);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('ss_wallet_updated'));
        }
      }
    },
    onRemoteTransfers: (remoteTransfers) => {
      if (isStopped || !remoteTransfers.length) return;
      const existing = getCoinTransfers();
      const map = new Map<string, CoinTransferRecord>();
      existing.forEach((item) => map.set(item.id, item));

      let addedNew = false;
      remoteTransfers.forEach((t) => {
        if (!t || !t.id) return;
        const prev = map.get(t.id);
        if (!prev) {
          addedNew = true;
        }
        map.set(t.id, t);

        // Ensure WalletTransaction ledger reflects every synced transfer for this customer
        const isSender = t.fromPhone.replace(/[^0-9]/g, '').slice(-10) === cleanPhone;
        const isReceiver = t.toPhone.replace(/[^0-9]/g, '').slice(-10) === cleanPhone;
        const cashEq = (t.coins / 1000) * 100;

        if (isSender) {
          addWalletTransaction({
            id: `txn-tr-out-${t.id}`,
            customerPhone: cleanPhone,
            type: 'redeem',
            points: -t.coins,
            cashEquivalent: cashEq,
            description:
              t.destination === 'bill_to_win'
                ? t.fromPhone === t.toPhone
                  ? `Moved ${t.coins.toLocaleString()} SS Coins to My Bill to Win${t.note ? ` · ${t.note}` : ''}`
                  : `Transfer SS Coin to ${t.toName} (+91 ${t.toPhone}) [Bill to Win]${t.note ? ` · ${t.note}` : ''}`
                : `Transfer SS Coin to ${t.toName} (+91 ${t.toPhone})${t.note ? ` · ${t.note}` : ''}`,
            date: t.createdAt,
            transferId: t.id,
            counterpartyPhone: t.toPhone,
            counterpartyName: t.toName,
            direction: 'sent',
            destination: t.destination,
            channel: t.channel,
            note: t.note
          });
        }

        if (isReceiver && t.destination === 'wallet' && !isSender) {
          addWalletTransaction({
            id: `txn-tr-in-${t.id}`,
            customerPhone: cleanPhone,
            type: 'earn',
            points: t.coins,
            cashEquivalent: cashEq,
            description: `Received SS Coin from ${t.fromName} (+91 ${t.fromPhone})${t.note ? ` · ${t.note}` : ''}`,
            date: t.createdAt,
            transferId: t.id,
            counterpartyPhone: t.fromPhone,
            counterpartyName: t.fromName,
            direction: 'received',
            destination: t.destination,
            channel: t.channel,
            note: t.note
          });
        }
      });

      const merged = Array.from(map.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      try {
        localStorage.setItem(COIN_TRANSFERS_KEY, JSON.stringify(merged.slice(0, 300)));
      } catch {
        // ignore
      }
      if (addedNew && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('ss_coin_transfers_updated'));
        window.dispatchEvent(new Event('ss_wallet_updated'));
      }
    },
    onRemoteRequests: (remoteRequests) => {
      if (isStopped || !remoteRequests.length) return;
      const existing = getSSCoinRequests();
      const map = new Map<string, SSCoinRequest>();
      existing.forEach((r) => map.set(r.id, r));
      let changed = false;
      remoteRequests.forEach((r) => {
        const prev = map.get(r.id);
        if (!prev || prev.status !== r.status) changed = true;
        map.set(r.id, r);
      });
      if (changed) {
        const merged = Array.from(map.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        saveSSCoinRequests(merged);
      }
    },
    onRemoteBillToWinEntries: (remoteEntries) => {
      if (isStopped || !remoteEntries.length) return;
      const existing = getBuildToWinEntries();
      const map = new Map<string, BuildToWinEntry>();
      existing.forEach((e) => map.set(e.id, e));
      let addedNew = false;
      remoteEntries.forEach((entry) => {
        if (!entry || !entry.id) return;
        if (!map.has(entry.id)) addedNew = true;
        const prev = map.get(entry.id);
        map.set(entry.id, {
          ...(prev || {}),
          ...entry,
          hasPhoto: Boolean(entry.hasPhoto ?? prev?.hasPhoto),
          sentToWhatsApp: Boolean(entry.sentToWhatsApp ?? prev?.sentToWhatsApp),
          photoPreviewUrl: prev?.photoPreviewUrl
        });
      });
      if (addedNew) {
        const merged = Array.from(map.values()).sort(
          (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        );
        try {
          localStorage.setItem(BUILD_TO_WIN_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // ignore
        }
        const status = getBillToWinLevelStatus(cleanPhone);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('ss_build_to_win_updated', {
              detail: { phone: cleanPhone, newTotalAmount: status.activeBalance }
            })
          );
        }
      }
    }
  });
}

/**
 * Converts SS Coins into a real cash discount voucher.
 * Rule: 1000 SS Coins = ₹100 Cash.
 * One-time use voucher generated. SS Coins immediately deducted.
 */
export function convertPointsToCashVoucher(
  phone: string,
  pointsToConvert: number
): { success: boolean; voucher?: CashVoucher; error?: string; remainingPoints?: number } {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  if (!cleanPhone) {
    return { success: false, error: 'Customer phone number required' };
  }

  if (pointsToConvert < 1000 || pointsToConvert % 1000 !== 0) {
    return {
      success: false,
      error: 'SS Coins must be at least 1,000 and in multiples of 1,000 (e.g. 1,000 SS Coins = ₹100)'
    };
  }

  const accounts = getCustomerAccounts();
  const customer = accounts.find((a) => a.whatsappNumber === cleanPhone);
  if (!customer) {
    return { success: false, error: 'Customer account not found' };
  }

  if ((customer.points || 0) < pointsToConvert) {
    return {
      success: false,
      error: `Insufficient SS Coins! You have ${(customer.points || 0).toLocaleString()} SS Coins, but requested ${pointsToConvert.toLocaleString()} SS Coins.`
    };
  }

  // Calculate Cash: 1000 SS Coins = ₹100
  const cashAmount = (pointsToConvert / 1000) * 100;

  // Deduct SS Coins from account
  customer.points -= pointsToConvert;
  saveCustomerAccount(customer);

  const current = getCurrentCustomer();
  if (current && current.whatsappNumber === cleanPhone) {
    setCurrentCustomer(customer);
  }

  // Generate unique one-time cash voucher code: e.g. SS-CASH-100-K7W2
  const token = Math.random().toString(36).substring(2, 6).toUpperCase();
  const voucherCode = `SS-CASH-${cashAmount}-${token}`;

  const voucher: CashVoucher = {
    id: `cash-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    code: voucherCode,
    customerPhone: cleanPhone,
    pointsRedeemed: pointsToConvert,
    cashAmount,
    createdAt: new Date().toISOString(),
    status: 'active'
  };

  saveCashVoucher(voucher);

  // Record transaction in history
  addWalletTransaction({
    id: `txn-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    customerPhone: cleanPhone,
    type: 'redeem',
    points: -pointsToConvert,
    cashEquivalent: cashAmount,
    description: `Claimed ₹${cashAmount} Cash Voucher (${pointsToConvert.toLocaleString()} SS Coins)`,
    date: new Date().toISOString()
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ss_wallet_updated'));
  }

  return {
    success: true,
    voucher,
    remainingPoints: customer.points
  };
}

/**
 * Marks a cash voucher as USED (strictly one-time use).
 */
export function useCashVoucher(
  voucherCode: string,
  billNumber?: string
): { success: boolean; error?: string; voucher?: CashVoucher } {
  const cleanCode = voucherCode.trim().toUpperCase();
  const vouchers = getCashVouchers();
  const voucher = vouchers.find((v) => v.code.toUpperCase() === cleanCode);

  if (!voucher) {
    return { success: false, error: 'Cash voucher code not found. Please verify the code.' };
  }

  if (voucher.status === 'used') {
    return {
      success: false,
      error: `This Cash Voucher (${voucher.code}) was already USED on ${new Date(voucher.usedAt || '').toLocaleString()}. It is strictly one-time use.`
    };
  }

  voucher.status = 'used';
  voucher.usedAt = new Date().toISOString();
  if (billNumber) {
    voucher.usedBillNumber = billNumber.trim().toUpperCase();
  }

  saveCashVoucher(voucher);

  return {
    success: true,
    voucher
  };
}

/**
 * Loads points into customer wallet (Earn money, Daily Check-in, Bill rewards, Welcome bonus)
 */
export function loadPointsToWallet(
  phone: string,
  pointsToAdd: number,
  reason: string
): { success: boolean; updatedAccount?: CustomerAccount; error?: string } {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const accounts = getCustomerAccounts();
  let customer = accounts.find((a) => a.whatsappNumber === cleanPhone);

  if (!customer) {
    const active = getCurrentCustomer();
    if (active && active.whatsappNumber.replace(/[^0-9]/g, '') === cleanPhone) {
      customer = { ...active };
    }
  }

  if (!customer) {
    return { success: false, error: 'Customer account not found' };
  }

  const updatedCustomer: CustomerAccount = {
    ...customer,
    points: (customer.points || 0) + pointsToAdd
  };
  saveCustomerAccount(updatedCustomer);

  const current = getCurrentCustomer();
  if (!current || current.whatsappNumber.replace(/[^0-9]/g, '') === cleanPhone) {
    setCurrentCustomer(updatedCustomer);
  }

  addWalletTransaction({
    id: `txn-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    customerPhone: cleanPhone,
    type: 'earn',
    points: pointsToAdd,
    cashEquivalent: (pointsToAdd / 1000) * 100,
    description: reason,
    date: new Date().toISOString()
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ss_wallet_updated'));
  }

  return {
    success: true,
    updatedAccount: updatedCustomer
  };
}

/**
 * Deducts coins/points from customer wallet for game entry (e.g. 80 Coins for Crorepati)
 */
export function deductPointsForGameEntry(
  phone: string,
  entryFee: number,
  reason: string
): { success: boolean; updatedAccount?: CustomerAccount; error?: string } {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const accounts = getCustomerAccounts();
  let customer = accounts.find((a) => a.whatsappNumber === cleanPhone);

  if (!customer) {
    const active = getCurrentCustomer();
    if (active && active.whatsappNumber.replace(/[^0-9]/g, '') === cleanPhone) {
      customer = { ...active };
    }
  }

  if (!customer) {
    return { success: false, error: 'Customer account not found.' };
  }

  const currentBalance = customer.points || 0;
  if (currentBalance < entryFee) {
    return {
      success: false,
      error: `Insufficient SS Coins! You need ${entryFee.toLocaleString()} SS Coins to play. Current balance: ${currentBalance.toLocaleString()} SS Coins.`
    };
  }

  const updatedCustomer: CustomerAccount = {
    ...customer,
    points: Math.max(0, currentBalance - entryFee)
  };
  saveCustomerAccount(updatedCustomer);

  const current = getCurrentCustomer();
  if (!current || current.whatsappNumber.replace(/[^0-9]/g, '') === cleanPhone) {
    setCurrentCustomer(updatedCustomer);
  }

  addWalletTransaction({
    id: `txn-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    customerPhone: cleanPhone,
    type: 'redeem',
    points: -entryFee,
    cashEquivalent: 0,
    description: reason,
    date: new Date().toISOString()
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ss_wallet_updated'));
  }

  return {
    success: true,
    updatedAccount: updatedCustomer
  };
}

/**
 * Transfers SS Coins from one customer account to another mobile number.
 */
export function transferSSCoins(params: {
  senderPhone: string;
  recipientPhone: string;
  recipientName?: string;
  amount: number;
  note?: string;
  channel?: 'wallet_transfer' | 'qr_scan' | 'coin_request';
}): {
  success: boolean;
  updatedSender?: CustomerAccount;
  recipientAccount?: CustomerAccount;
  transferRecord?: CoinTransferRecord;
  error?: string;
} {
  const cleanSender = params.senderPhone.replace(/[^0-9]/g, '').slice(-10);
  const cleanRecipient = params.recipientPhone.replace(/[^0-9]/g, '').slice(-10);
  const amount = Math.floor(Number(params.amount));
  const note = params.note?.trim();
  const channel = params.channel || 'wallet_transfer';

  if (cleanSender.length !== 10) {
    return { success: false, error: 'Valid sender mobile number is required.' };
  }
  if (cleanRecipient.length !== 10) {
    return {
      success: false,
      error: 'சரியான 10 இலக்க பெறுநர் மொபைல் நம்பரை உள்ளிடவும் (Please enter a valid 10-digit recipient mobile number).'
    };
  }
  if (cleanSender === cleanRecipient) {
    return {
      success: false,
      error: 'உங்கள் சொந்த நம்பருக்கே SS Coin அனுப்ப முடியாது (Cannot transfer SS Coins to your own number).'
    };
  }
  if (isNaN(amount) || amount <= 0) {
    return {
      success: false,
      error: 'குறைந்தபட்சம் 1 SS Coin உள்ளிடவும் (Enter a valid SS Coin amount greater than 0).'
    };
  }

  const accounts = getCustomerAccounts();
  let sender = accounts.find((a) => a.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanSender);
  if (!sender) {
    const active = getCurrentCustomer();
    if (active && active.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanSender) {
      sender = { ...active };
    }
  }
  if (!sender) {
    return { success: false, error: 'Sender account not found.' };
  }

  const senderBalance = sender.points || 0;
  if (senderBalance < amount) {
    return {
      success: false,
      error: `போதுமான SS Coin இல்லை! உங்கள் இருப்பு: ${senderBalance.toLocaleString()} SS Coins (Insufficient balance).`
    };
  }

  // Deduct from sender
  const updatedSender: CustomerAccount = {
    ...sender,
    points: senderBalance - amount
  };
  saveCustomerAccount(updatedSender, true);

  const current = getCurrentCustomer();
  if (current && current.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanSender) {
    setCurrentCustomer(updatedSender);
  }

  // Credit recipient (create wallet account if not yet registered so coins wait for them)
  let recipient = accounts.find((a) => a.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanRecipient);
  if (recipient) {
    recipient = {
      ...recipient,
      name:
        recipient.name && !recipient.name.startsWith('Member ')
          ? recipient.name
          : params.recipientName?.trim() || recipient.name,
      points: (recipient.points || 0) + amount
    };
  } else {
    recipient = {
      whatsappNumber: cleanRecipient,
      password: cleanRecipient.slice(-4),
      name: params.recipientName?.trim() || `Member ${cleanRecipient.slice(-4)}`,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      points: amount,
      status: 'active'
    };
  }
  saveCustomerAccount(recipient, true);

  const nowIso = new Date().toISOString();
  const cashEq = (amount / 1000) * 100;
  const senderNameClean = updatedSender.name?.trim() || `Member ${cleanSender.slice(-4)}`;
  const recipientNameClean =
    (recipient.name && !recipient.name.startsWith('Member ')
      ? recipient.name.trim()
      : params.recipientName?.trim()) ||
    recipient.name ||
    `Member ${cleanRecipient.slice(-4)}`;
  const senderDisplay = `${senderNameClean} (+91 ${cleanSender})`;
  const recipientDisplay = `${recipientNameClean} (+91 ${cleanRecipient})`;

  const transferId = `TRN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const transferRecord: CoinTransferRecord = {
    id: transferId,
    fromPhone: cleanSender,
    fromName: senderNameClean,
    toPhone: cleanRecipient,
    toName: recipientNameClean,
    coins: amount,
    destination: 'wallet',
    channel,
    note: note || undefined,
    senderBalanceAfter: updatedSender.points || 0,
    receiverBalanceAfter: recipient.points || 0,
    createdAt: nowIso,
    status: 'completed'
  };
  saveCoinTransferRecord(transferRecord);

  addWalletTransaction({
    id: `txn-tr-out-${transferId}`,
    customerPhone: cleanSender,
    type: 'redeem',
    points: -amount,
    cashEquivalent: cashEq,
    description: `Transfer SS Coin to ${recipientDisplay}${note ? ` · ${note}` : ''}`,
    date: nowIso,
    transferId,
    counterpartyPhone: cleanRecipient,
    counterpartyName: recipientNameClean,
    direction: 'sent',
    destination: 'wallet',
    channel,
    note
  });

  addWalletTransaction({
    id: `txn-tr-in-${transferId}`,
    customerPhone: cleanRecipient,
    type: 'earn',
    points: amount,
    cashEquivalent: cashEq,
    description: `Received SS Coin from ${senderDisplay}${note ? ` · ${note}` : ''}`,
    date: nowIso,
    transferId,
    counterpartyPhone: cleanSender,
    counterpartyName: senderNameClean,
    direction: 'received',
    destination: 'wallet',
    channel,
    note
  });

  syncCoinTransferToFirestore({
    transfer: transferRecord,
    senderWallet: {
      phone: cleanSender,
      name: senderNameClean,
      points: updatedSender.points || 0,
      status: updatedSender.status
    },
    receiverWallet: {
      phone: cleanRecipient,
      name: recipientNameClean,
      points: recipient.points || 0,
      status: recipient.status
    }
  }).catch(() => {});

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ss_wallet_updated'));
  }

  return {
    success: true,
    updatedSender,
    recipientAccount: recipient,
    transferRecord
  };
}

// ---------------------------------------------------------------------------
// QR MEMBER PROFILE PARSER & TRANSFER PIN + BILL TO WIN COIN SEND ENGINE
// ---------------------------------------------------------------------------

export interface ScannedMemberProfile {
  isMemberQR: boolean;
  phone: string;
  name: string;
  memberId: string;
  raw: string;
  account?: CustomerAccount;
}

/**
 * Detects whether a scanned QR string represents a Customer Profile QR
 * (e.g. `https://sssmart.in/member?phone=9876543210&name=...&id=SS-...`,
 * JSON member payload, `SS-XXXXXX`, or raw 10-digit Indian mobile number).
 */
export function parseMemberProfileFromQR(rawCode: string): ScannedMemberProfile {
  const trimmed = (rawCode || '').trim();
  const emptyResult: ScannedMemberProfile = {
    isMemberQR: false,
    phone: '',
    name: '',
    memberId: '',
    raw: trimmed
  };
  if (!trimmed) return emptyResult;

  const accounts = getCustomerAccounts();
  let detectedPhone = '';
  let detectedName = '';
  let detectedMemberId = '';

  // 1. URL format from CustomerQRModal: https://sssmart.in/member?phone=...&name=...&id=SS-...
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes('/member') || /phone=/i.test(trimmed)) {
    try {
      const normalizedUrl = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://sssmart.in/${trimmed.replace(/^\/+/, '')}`;
      const url = new URL(normalizedUrl);
      const phoneParam = (url.searchParams.get('phone') || url.searchParams.get('mobile') || '')
        .replace(/[^0-9]/g, '')
        .slice(-10);
      const nameParam = (url.searchParams.get('name') || '').trim();
      const idParam = (url.searchParams.get('id') || '').trim();

      if (phoneParam.length === 10) {
        detectedPhone = phoneParam;
        detectedName = nameParam;
        detectedMemberId = idParam || `SS-${phoneParam.slice(-6)}`;
      }
    } catch {
      // fallback regex if malformed URL
      const phoneMatch = trimmed.match(/phone=([^&\s]+)/i);
      if (phoneMatch) {
        const cleaned = decodeURIComponent(phoneMatch[1]).replace(/[^0-9]/g, '').slice(-10);
        if (cleaned.length === 10) {
          detectedPhone = cleaned;
          const nameMatch = trimmed.match(/name=([^&\s]+)/i);
          const idMatch = trimmed.match(/id=([^&\s]+)/i);
          detectedName = nameMatch ? decodeURIComponent(nameMatch[1]) : '';
          detectedMemberId = idMatch ? decodeURIComponent(idMatch[1]) : `SS-${cleaned.slice(-6)}`;
        }
      }
    }
  }

  // 2. JSON payload format
  if (!detectedPhone && trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      const rawPhone = String(parsed.phone || parsed.whatsappNumber || parsed.mobile || '')
        .replace(/[^0-9]/g, '')
        .slice(-10);
      if (rawPhone.length === 10) {
        detectedPhone = rawPhone;
        detectedName = String(parsed.name || '').trim();
        detectedMemberId = String(parsed.memberId || parsed.id || `SS-${rawPhone.slice(-6)}`).trim();
      }
    } catch {
      // ignore non-JSON
    }
  }

  // 3. SS-XXXXXX Member ID (exactly 6 trailing digits, never bill codes)
  if (!detectedPhone) {
    const memberIdMatch = trimmed.match(/^SS-(\d{6})$/i);
    if (memberIdMatch) {
      const last6 = memberIdMatch[1];
      const matched = accounts.find(
        (a) => a.whatsappNumber.replace(/[^0-9]/g, '').slice(-6) === last6
      );
      if (matched) {
        detectedPhone = matched.whatsappNumber.replace(/[^0-9]/g, '').slice(-10);
        detectedName = matched.name || '';
        detectedMemberId = `SS-${last6}`;
      }
    }
  }

  // 4. Raw 10-digit Indian mobile number or +91XXXXXXXXXX
  if (!detectedPhone) {
    const digitsOnly = trimmed.replace(/[^0-9]/g, '');
    if (/^[6-9]\d{9}$/.test(digitsOnly)) {
      detectedPhone = digitsOnly;
    } else if (/^91[6-9]\d{9}$/.test(digitsOnly)) {
      detectedPhone = digitsOnly.slice(-10);
    }
  }

  if (!detectedPhone) return emptyResult;

  const matchedAccount = accounts.find(
    (a) => a.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === detectedPhone
  );

  const finalName =
    (matchedAccount?.name && !matchedAccount.name.startsWith('Member ')
      ? matchedAccount.name
      : '') ||
    detectedName ||
    matchedAccount?.name ||
    `Member ${detectedPhone.slice(-4)}`;

  return {
    isMemberQR: true,
    phone: detectedPhone,
    name: finalName,
    memberId: detectedMemberId || `SS-${detectedPhone.slice(-6)}`,
    raw: trimmed,
    account: matchedAccount
  };
}

function findCustomerAccountMutable(cleanPhone: string): CustomerAccount | null {
  const accounts = getCustomerAccounts();
  const found = accounts.find(
    (a) => a.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanPhone
  );
  if (found) return { ...found };
  const active = getCurrentCustomer();
  if (active && active.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanPhone) {
    return { ...active };
  }
  return null;
}

function syncCustomerAccountAndCurrent(account: CustomerAccount): void {
  saveCustomerAccount(account);
  const current = getCurrentCustomer();
  if (
    current &&
    current.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) ===
      account.whatsappNumber.replace(/[^0-9]/g, '').slice(-10)
  ) {
    setCurrentCustomer(account);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ss_wallet_updated'));
  }
}

export function hasCustomerTransferPin(phoneInput: string): boolean {
  const cleanPhone = (phoneInput || '').replace(/[^0-9]/g, '').slice(-10);
  if (cleanPhone.length !== 10) return false;
  const account = findCustomerAccountMutable(cleanPhone);
  return Boolean(account?.transferPin && /^\d{4,6}$/.test(account.transferPin));
}

export function createCustomerTransferPin(
  phoneInput: string,
  pinInput: string
): { success: boolean; updatedAccount?: CustomerAccount; error?: string } {
  const cleanPhone = (phoneInput || '').replace(/[^0-9]/g, '').slice(-10);
  const cleanPin = (pinInput || '').trim();
  if (!/^\d{4}$/.test(cleanPin)) {
    return {
      success: false,
      error: '4 இலக்க PIN எண்ணை உள்ளிடவும் (Please enter a valid 4-digit numeric PIN).'
    };
  }
  const account = findCustomerAccountMutable(cleanPhone);
  if (!account) {
    return { success: false, error: 'Customer account not found.' };
  }

  const updated: CustomerAccount = {
    ...account,
    transferPin: cleanPin,
    pinResetStatus: 'none',
    pinResetCareCode: undefined,
    pinResetRequestedAt: undefined
  };
  syncCustomerAccountAndCurrent(updated);
  return { success: true, updatedAccount: updated };
}

export function verifyCustomerTransferPin(
  phoneInput: string,
  pinInput: string
): { success: boolean; error?: string } {
  const cleanPhone = (phoneInput || '').replace(/[^0-9]/g, '').slice(-10);
  const cleanPin = (pinInput || '').trim();
  const account = findCustomerAccountMutable(cleanPhone);
  if (!account || !account.transferPin) {
    return { success: false, error: 'Transfer PIN is not set yet.' };
  }
  if (cleanPin !== account.transferPin) {
    return {
      success: false,
      error:
        'தவறான PIN எண்! சரியான PIN-ஐ உள்ளிடவும் அல்லது "Forgot PIN?" மூலம் Customer Care உதவியைப் பெறவும்.'
    };
  }
  return { success: true };
}

/**
 * Customer requests PIN Reset help from Customer Care (+91 72993 99199).
 * Generates a Customer Care verification code for Admin/Customer Care to confirm & assist.
 */
export function requestCustomerCarePinReset(phoneInput: string): {
  success: boolean;
  updatedAccount?: CustomerAccount;
  error?: string;
} {
  const cleanPhone = (phoneInput || '').replace(/[^0-9]/g, '').slice(-10);
  const account = findCustomerAccountMutable(cleanPhone);
  if (!account) {
    return { success: false, error: 'Customer account not found.' };
  }
  const careCode =
    account.pinResetCareCode || String(Math.floor(1000 + Math.random() * 9000));
  const updated: CustomerAccount = {
    ...account,
    pinResetStatus: account.pinResetStatus === 'approved' ? 'approved' : 'pending',
    pinResetRequestedAt: new Date().toISOString(),
    pinResetCareCode: careCode
  };
  syncCustomerAccountAndCurrent(updated);
  return { success: true, updatedAccount: updated };
}

/**
 * Admin / Customer Care action: either immediately clears/approves PIN reset or generates a Care Verification Code.
 */
export function adminIssuePinResetHelp(
  phoneInput: string,
  mode: 'clear_pin' | 'generate_code'
): { success: boolean; updatedAccount?: CustomerAccount; careCode?: string; error?: string } {
  const cleanPhone = (phoneInput || '').replace(/[^0-9]/g, '').slice(-10);
  const account = findCustomerAccountMutable(cleanPhone);
  if (!account) {
    return { success: false, error: 'Customer account not found.' };
  }

  if (mode === 'clear_pin') {
    const updated: CustomerAccount = {
      ...account,
      transferPin: undefined,
      pinResetStatus: 'approved',
      pinResetCareCode: undefined,
      pinResetRequestedAt: account.pinResetRequestedAt || new Date().toISOString()
    };
    syncCustomerAccountAndCurrent(updated);
    return { success: true, updatedAccount: updated };
  }

  const careCode = String(Math.floor(1000 + Math.random() * 9000));
  const updated: CustomerAccount = {
    ...account,
    pinResetStatus: 'approved',
    pinResetCareCode: careCode,
    pinResetRequestedAt: account.pinResetRequestedAt || new Date().toISOString()
  };
  syncCustomerAccountAndCurrent(updated);
  return { success: true, updatedAccount: updated, careCode };
}

/**
 * Completes changing the customer's Transfer PIN after Customer Care help / approval.
 */
export function completePinResetWithCustomerCare(params: {
  phone: string;
  newPin: string;
  careCode?: string;
}): { success: boolean; updatedAccount?: CustomerAccount; error?: string } {
  const cleanPhone = (params.phone || '').replace(/[^0-9]/g, '').slice(-10);
  const cleanNewPin = (params.newPin || '').trim();
  const cleanCareCode = (params.careCode || '').trim();

  if (!/^\d{4}$/.test(cleanNewPin)) {
    return {
      success: false,
      error: 'புதிய PIN 4 இலக்க எண்ணாக இருக்க வேண்டும் (New PIN must be 4 digits).'
    };
  }

  const account = findCustomerAccountMutable(cleanPhone);
  if (!account) {
    return { success: false, error: 'Customer account not found.' };
  }

  const isApprovedByCare = account.pinResetStatus === 'approved';
  const hasMatchingCareCode =
    Boolean(account.pinResetCareCode) && cleanCareCode === account.pinResetCareCode;

  if (!isApprovedByCare && !hasMatchingCareCode) {
    return {
      success: false,
      error:
        'முதலில் Customer Care (72993 99199) மூலம் உதவி கேட்டு Reset Approval அல்லது 4 இலக்க Care Verification Code பெறவும்.'
    };
  }

  const updated: CustomerAccount = {
    ...account,
    transferPin: cleanNewPin,
    pinResetStatus: 'none',
    pinResetCareCode: undefined,
    pinResetRequestedAt: undefined
  };
  syncCustomerAccountAndCurrent(updated);
  return { success: true, updatedAccount: updated };
}

/**
 * Reads all SS Coin Requests (filtered optionally for a phone number).
 */
export function getSSCoinRequests(phone?: string): SSCoinRequest[] {
  try {
    const raw = localStorage.getItem(SS_COIN_REQUESTS_KEY);
    if (!raw) return [];
    const list: SSCoinRequest[] = JSON.parse(raw);
    if (!phone) return list;
    const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
    return list.filter(
      (r) =>
        r.fromPhone.replace(/[^0-9]/g, '').slice(-10) === cleanPhone ||
        r.toPhone.replace(/[^0-9]/g, '').slice(-10) === cleanPhone
    );
  } catch {
    return [];
  }
}

function saveSSCoinRequests(list: SSCoinRequest[]): void {
  try {
    localStorage.setItem(SS_COIN_REQUESTS_KEY, JSON.stringify(list.slice(0, 200)));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('ss_coin_requests_updated'));
    }
  } catch {
    // ignore
  }
}

/**
 * Creates a Request SS Coin entry from requesterPhone to targetPhone.
 */
export function createSSCoinRequest(params: {
  requesterPhone: string;
  requesterName?: string;
  targetPhone: string;
  amount: number;
  note?: string;
}): { success: boolean; request?: SSCoinRequest; error?: string } {
  const cleanFrom = params.requesterPhone.replace(/[^0-9]/g, '').slice(-10);
  const cleanTo = params.targetPhone.replace(/[^0-9]/g, '').slice(-10);
  const amount = Math.floor(Number(params.amount));

  if (cleanFrom.length !== 10) {
    return { success: false, error: 'Requester mobile number is invalid.' };
  }
  if (cleanTo.length !== 10) {
    return {
      success: false,
      error: 'சரியான 10 இலக்க மொபைல் நம்பரை உள்ளிடவும் (Enter a valid 10-digit mobile number to request SS Coins).'
    };
  }
  if (cleanFrom === cleanTo) {
    return {
      success: false,
      error: 'உங்கள் சொந்த நம்பருக்கே Coin Request அனுப்ப முடியாது (Cannot request SS Coins from yourself).'
    };
  }
  if (isNaN(amount) || amount <= 0) {
    return { success: false, error: 'Enter a valid SS Coin amount greater than 0.' };
  }

  const accounts = getCustomerAccounts();
  const targetAcc = accounts.find((a) => a.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanTo);

  const req: SSCoinRequest = {
    id: `creq-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    fromPhone: cleanFrom,
    fromName: params.requesterName?.trim() || `Member ${cleanFrom.slice(-4)}`,
    toPhone: cleanTo,
    toName: targetAcc?.name,
    amount,
    note: params.note?.trim() || undefined,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  const existing = getSSCoinRequests();
  saveSSCoinRequests([req, ...existing]);
  syncCoinRequestToFirestore(req).catch(() => {});

  return { success: true, request: req };
}

/**
 * Responds to a pending SS Coin request (accept = transfers SS Coins, decline = rejects).
 */
export function respondToSSCoinRequest(params: {
  requestId: string;
  action: 'accept' | 'decline';
  responderPhone: string;
}): {
  success: boolean;
  request?: SSCoinRequest;
  updatedResponder?: CustomerAccount;
  error?: string;
} {
  const cleanResponder = params.responderPhone.replace(/[^0-9]/g, '').slice(-10);
  const all = getSSCoinRequests();
  const idx = all.findIndex((r) => r.id === params.requestId);
  if (idx < 0) {
    return { success: false, error: 'SS Coin request not found.' };
  }

  const req = all[idx];
  if (req.status !== 'pending') {
    return { success: false, error: `This request has already been ${req.status}.` };
  }
  if (req.toPhone.replace(/[^0-9]/g, '').slice(-10) !== cleanResponder) {
    return { success: false, error: 'You are not authorized to respond to this request.' };
  }

  if (params.action === 'decline') {
    const updatedReq: SSCoinRequest = {
      ...req,
      status: 'declined',
      respondedAt: new Date().toISOString()
    };
    all[idx] = updatedReq;
    saveSSCoinRequests(all);
    syncCoinRequestToFirestore(updatedReq).catch(() => {});
    return { success: true, request: updatedReq };
  }

  // Accept -> perform transfer
  const transferRes = transferSSCoins({
    senderPhone: cleanResponder,
    recipientPhone: req.fromPhone,
    recipientName: req.fromName,
    amount: req.amount,
    note: req.note || 'Approved SS Coin Request',
    channel: 'coin_request'
  });

  if (!transferRes.success) {
    return { success: false, error: transferRes.error };
  }

  const updatedReq: SSCoinRequest = {
    ...req,
    status: 'accepted',
    respondedAt: new Date().toISOString()
  };
  all[idx] = updatedReq;
  saveSSCoinRequests(all);
  syncCoinRequestToFirestore(updatedReq).catch(() => {});

  return {
    success: true,
    request: updatedReq,
    updatedResponder: transferRes.updatedSender
  };
}

/**
 * Adjusts customer SS Coins up or down (Admin wallet adjustment)
 */
export function adjustCustomerPoints(
  phone: string,
  pointsDelta: number,
  reason: string
): { success: boolean; updatedAccount?: CustomerAccount; error?: string } {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const accounts = getCustomerAccounts();
  const customer = accounts.find((a) => a.whatsappNumber === cleanPhone);

  if (!customer) {
    return { success: false, error: 'Customer account not found' };
  }

  const currentPoints = customer.points || 0;
  customer.points = Math.max(0, currentPoints + pointsDelta);
  saveCustomerAccount(customer);

  const current = getCurrentCustomer();
  if (current && current.whatsappNumber === cleanPhone) {
    setCurrentCustomer(customer);
  }

  addWalletTransaction({
    id: `txn-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    customerPhone: cleanPhone,
    type: pointsDelta >= 0 ? 'earn' : 'redeem',
    points: Math.abs(pointsDelta),
    cashEquivalent: (Math.abs(pointsDelta) / 1000) * 100,
    description: reason,
    date: new Date().toISOString()
  });

  return {
    success: true,
    updatedAccount: customer
  };
}

/**
 * Retrieves all bills submitted to claim SS Coins.
 */
export function getEarnedBills(): EarnedBillRecord[] {
  try {
    const raw = localStorage.getItem(EARNED_BILLS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/**
 * Saves an earned bill record.
 */
function saveEarnedBill(bill: EarnedBillRecord): void {
  try {
    const bills = getEarnedBills();
    bills.unshift(bill);
    localStorage.setItem(EARNED_BILLS_KEY, JSON.stringify(bills));

    saveServerGlobalUsedBill({
      billNumber: bill.billNumber,
      source: 'bill_to_points',
      billAmount: bill.billAmount,
      redeemedAt: bill.submittedAt,
      customerPhone: bill.customerPhone
    });

    if (typeof window !== 'undefined') {
      fetch('/api/bills/record-redeemed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          billNumber: bill.billNumber,
          billAmount: bill.billAmount,
          redeemedAt: bill.submittedAt,
          claimed: true,
          customerPhone: bill.customerPhone,
          source: 'bill_to_points',
          prize: {
            id: 'earned-bill-to-points',
            name: `${bill.pointsEarned} SS Coins`,
            category: 'Bill to Claim Coin'
          }
        })
      }).catch(() => {});
    }
  } catch {
    // ignore
  }
}

/**
 * Submits a store bill to claim SS Coins.
 * Rule:
 * - 100 Rs = 1 SS Coin
 * - 1,000 SS Coins = ₹100 Cash
 * - Minimum Bill Number 67800+
 * - One bill number can strictly only be used once globally across all accounts.
 */
export function submitBillToEarnPoints(params: {
  customerPhone: string;
  billNumber: string;
  billDate: string;
  billAmount: number;
  paymentMethod: 'cash' | 'card';
  billImageUrl?: string;
  billImageName?: string;
}): {
  success: boolean;
  pointsEarned?: number;
  record?: EarnedBillRecord;
  updatedAccount?: CustomerAccount;
  error?: string;
} {
  const cleanPhone = params.customerPhone.replace(/[^0-9]/g, '');
  if (!cleanPhone) {
    return { success: false, error: 'Customer phone number is required.' };
  }

  // Bill image is optional - if provided it is saved, but not blocking coin conversion
  const cleanBillNumber = params.billNumber.trim().toUpperCase();
  if (!cleanBillNumber || cleanBillNumber.length < 3) {
    return { success: false, error: 'Please enter a valid bill number.' };
  }

  const activeMinBill = getActiveStartingBillNumber();
  const minValidation = validateMinimumBillNumber(cleanBillNumber, activeMinBill);
  if (!minValidation.isValid) {
    return {
      success: false,
      error: minValidation.message || `Bill number must start at ${activeMinBill} or above.`
    };
  }

  if (!params.billDate) {
    return { success: false, error: 'Please select the bill date.' };
  }

  const amount = Number(params.billAmount);
  if (isNaN(amount) || amount < 100) {
    return {
      success: false,
      error: 'Minimum bill amount to claim SS Coins is ₹100 (100 Rs = 1 SS Coin).'
    };
  }

  // CRITICAL RULE: "One bill one time mattum dhaan work aganum" across ALL options
  const anywhereStatus = checkBillStatusAnywhere(cleanBillNumber);
  if (anywhereStatus.isUsed) {
    return {
      success: false,
      error:
        anywhereStatus.message ||
        `Bill #${cleanBillNumber} has already been used! One bill can strictly be used only once across all SS Super Market options.`
    };
  }

  // Calculate SS Coins: 100 Rs = 1 SS Coin (i.e. amount / 100)
  const pointsEarned = Math.floor(amount / 100);

  if (pointsEarned <= 0) {
    return {
      success: false,
      error: 'Bill amount must be at least ₹100 to claim at least 1 SS Coin (100 Rs = 1 SS Coin).'
    };
  }

  const record: EarnedBillRecord = {
    id: `ebill-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    billNumber: cleanBillNumber,
    billDate: params.billDate,
    billAmount: amount,
    paymentMethod: params.paymentMethod,
    pointsEarned,
    customerPhone: cleanPhone,
    submittedAt: new Date().toISOString(),
    billImageUrl: params.billImageUrl,
    billImageName: params.billImageName
  };

  saveEarnedBill(record);

  // Load SS Coins into customer wallet
  const loadResult = loadPointsToWallet(
    cleanPhone,
    pointsEarned,
    `Bill to Claim SS Coin #${cleanBillNumber} (₹${amount} via ${params.paymentMethod.toUpperCase()})`
  );

  return {
    success: true,
    pointsEarned,
    record,
    updatedAccount: loadResult.updatedAccount
  };
}

/**
 * Completes a one-time social media or feedback task.
 * YouTube: 10 Points
 * Instagram: 10 Points
 * WhatsApp Number Save (72993 99199): 10 Points
 * Google Review: 50 Points
 */
export function completeCustomerTask(
  phone: string,
  taskKey: 'youtube' | 'instagram' | 'saveContact' | 'googleReview'
): {
  success: boolean;
  pointsAwarded?: number;
  updatedAccount?: CustomerAccount;
  error?: string;
} {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const accounts = getCustomerAccounts();
  const customer = accounts.find((a) => a.whatsappNumber === cleanPhone);

  if (!customer) {
    return { success: false, error: 'Customer account not found.' };
  }

  if (customer.completedTasks && customer.completedTasks[taskKey]) {
    return {
      success: false,
      error: 'This task has already been completed! SS Coins can only be earned once.'
    };
  }

  const taskConfig: Record<string, { points: number; label: string }> = {
    youtube: { points: 10, label: 'YouTube Channel Subscription' },
    instagram: { points: 10, label: 'Instagram Page Follow' },
    saveContact: { points: 10, label: 'Saved SS Super Market (72993 99199)' },
    googleReview: { points: 50, label: 'Google Review Feedback' }
  };

  const config = taskConfig[taskKey];
  const points = config ? config.points : 10;
  const label = config ? config.label : 'Task Reward';

  // Mark task as completed on customer record
  customer.completedTasks = {
    ...(customer.completedTasks || {}),
    [taskKey]: true
  };

  saveCustomerAccount(customer);

  const current = getCurrentCustomer();
  if (current && current.whatsappNumber === cleanPhone) {
    setCurrentCustomer(customer);
  }

  // Award points into customer wallet
  const res = loadPointsToWallet(cleanPhone, points, `Completed: ${label}`);

  return {
    success: true,
    pointsAwarded: points,
    updatedAccount: res.updatedAccount || customer
  };
}

// ============================================================================
// GOOGLE BUSINESS REVIEW VERIFICATION & SCRATCH UNLOCK ENGINE
// One-time review per account before scratching: https://share.google/G4fFPUMagWpTiCNyi
// ============================================================================
export const SS_GOOGLE_BUSINESS_REVIEW_URL = 'https://share.google/G4fFPUMagWpTiCNyi';

/**
 * Checks if a customer account has already completed the mandatory Google Review.
 * One-time requirement per account!
 */
export function hasCustomerGivenReview(phoneOrId?: string): boolean {
  if (typeof window === 'undefined') return false;
  const cleanPhone = phoneOrId ? String(phoneOrId).replace(/[^0-9]/g, '') : '';

  // 1. Check local storage key for specific phone
  if (cleanPhone) {
    if (localStorage.getItem(`ss_review_given_${cleanPhone}`) === 'true') {
      return true;
    }
  }

  // 2. Check current logged-in customer session
  const current = getCurrentCustomer();
  if (current) {
    if (current.hasGivenReview || current.completedTasks?.googleReview) {
      return true;
    }
    const currentClean = current.whatsappNumber.replace(/[^0-9]/g, '');
    if (currentClean && localStorage.getItem(`ss_review_given_${currentClean}`) === 'true') {
      return true;
    }
    if (cleanPhone && currentClean === cleanPhone) {
      if (current.hasGivenReview || current.completedTasks?.googleReview) {
        return true;
      }
    }
  }

  // 3. Check customer database record
  if (cleanPhone) {
    const accounts = getCustomerAccounts();
    const customer = accounts.find((a) => a.whatsappNumber === cleanPhone);
    if (customer && (customer.hasGivenReview || customer.completedTasks?.googleReview)) {
      return true;
    }
  }

  // 4. Device fallback for guest/unauthenticated
  if (!cleanPhone && localStorage.getItem('ss_review_given_device') === 'true') {
    return true;
  }

  return false;
}

export const isCustomerReviewGiven = hasCustomerGivenReview;

/**
 * Marks Google Review as given for this account.
 * Immediately unlocks Scratch Card, awards 50 bonus loyalty points,
 * and permanently saves so subsequent scratches run normally without asking again!
 */
export function markCustomerReviewGiven(phoneOrId?: string): {
  success: boolean;
  updatedAccount?: CustomerAccount;
  pointsAwarded?: number;
} {
  if (typeof window === 'undefined') return { success: true };
  const cleanPhone = phoneOrId ? String(phoneOrId).replace(/[^0-9]/g, '') : '';
  const timestamp = new Date().toISOString();

  // 1. Persist in localStorage
  if (cleanPhone) {
    localStorage.setItem(`ss_review_given_${cleanPhone}`, 'true');
  }
  localStorage.setItem('ss_review_given_device', 'true');

  const targetPhone = cleanPhone || getCurrentCustomer()?.whatsappNumber;
  let updatedAccount: CustomerAccount | undefined;
  let pointsAwarded = 0;

  // 2. Update customer account & wallet
  if (targetPhone) {
    const cleanTarget = targetPhone.replace(/[^0-9]/g, '');
    const accounts = getCustomerAccounts();
    const customer = accounts.find((a) => a.whatsappNumber === cleanTarget);

    if (customer) {
      customer.hasGivenReview = true;
      customer.reviewedAt = timestamp;
      customer.completedTasks = {
        ...(customer.completedTasks || {}),
        googleReview: true
      };

      saveCustomerAccount(customer);
      updatedAccount = customer;

      const current = getCurrentCustomer();
      if (current && current.whatsappNumber === cleanTarget) {
        current.hasGivenReview = true;
        current.reviewedAt = timestamp;
        current.completedTasks = customer.completedTasks;
        setCurrentCustomer(current);
      }

      // Bonus: Reward 50 SS Coins into wallet if not already given!
      try {
        const walletResult = loadPointsToWallet(
          cleanTarget,
          50,
          'Google Review Bonus (+50 SS Coins) - Scratch Card Unlocked!'
        );
        if (walletResult.updatedAccount) {
          updatedAccount = walletResult.updatedAccount;
          pointsAwarded = 50;
        }
      } catch {}
    }
  }

  // Dispatch global event for live reactivity across UI components
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('ss_customer_review_completed', {
        detail: { phone: targetPhone, timestamp }
      })
    );
  }

  return {
    success: true,
    updatedAccount,
    pointsAwarded
  };
}

// ---------------------------------------------------------------------------
// FREE SANITARY NAPKINS & SAMPLES ENGINE (SS CARE SOCIAL INITIATIVE)
// Monthly 100 Free Napkins | 1 Pack Per User Per Month | +50 Pts on Feedback
// ---------------------------------------------------------------------------

export const MONTHLY_NAPKIN_QUOTA = 100;

export function getFreeNapkinClaims(phone?: string): FreeNapkinClaim[] {
  try {
    const raw = localStorage.getItem(FREE_NAPKINS_KEY);
    if (!raw) return [];
    const claims: FreeNapkinClaim[] = JSON.parse(raw);
    if (!phone) return claims;
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    return claims.filter((c) => c.customerPhone === cleanPhone);
  } catch {
    return [];
  }
}

export function saveFreeNapkinClaim(claim: FreeNapkinClaim): void {
  try {
    const claims = getFreeNapkinClaims();
    const index = claims.findIndex((c) => c.id === claim.id);
    if (index >= 0) {
      claims[index] = claim;
    } else {
      claims.unshift(claim);
    }
    localStorage.setItem(FREE_NAPKINS_KEY, JSON.stringify(claims));
  } catch {
    // ignore
  }
}

export function getCurrentMonthKey(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getMonthlyNapkinStats(): {
  totalClaimsThisMonth: number;
  monthlyQuota: number;
  remainingQuota: number;
} {
  const currentMonth = getCurrentMonthKey();
  const allClaims = getFreeNapkinClaims();
  const claimsThisMonth = allClaims.filter((c) => c.monthKey === currentMonth);
  const total = claimsThisMonth.length;
  const remaining = Math.max(0, MONTHLY_NAPKIN_QUOTA - total);
  return {
    totalClaimsThisMonth: total,
    monthlyQuota: MONTHLY_NAPKIN_QUOTA,
    remainingQuota: remaining
  };
}

export function hasUserClaimedNapkinThisMonth(phone: string): {
  claimed: boolean;
  claim?: FreeNapkinClaim;
  nextEligibleMonth?: string;
} {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  if (!cleanPhone) return { claimed: false };

  const currentMonth = getCurrentMonthKey();
  const claims = getFreeNapkinClaims(cleanPhone);
  const currentMonthClaim = claims.find((c) => c.monthKey === currentMonth);

  if (currentMonthClaim) {
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const nextEligibleMonth = nextMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    return {
      claimed: true,
      claim: currentMonthClaim,
      nextEligibleMonth
    };
  }

  return { claimed: false };
}

export function createFreeNapkinClaim(
  phone: string,
  periodDetails: FreeNapkinPeriodDetails,
  address: FreeNapkinDeliveryAddress
): { success: boolean; claim?: FreeNapkinClaim; error?: string } {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  if (!cleanPhone) {
    return { success: false, error: 'Customer mobile number is required.' };
  }

  // Verify monthly limit: 1 pack per user per month
  const check = hasUserClaimedNapkinThisMonth(cleanPhone);
  if (check.claimed) {
    return {
      success: false,
      error: `You have already claimed your free monthly pack for this month (${getCurrentMonthKey()}). As per SS Super Market policy, each customer can claim 1 free pack per month. Next eligible in ${check.nextEligibleMonth}.`
    };
  }

  // Check overall monthly quota (100 napkins per month)
  const stats = getMonthlyNapkinStats();
  if (stats.remainingQuota <= 0) {
    return {
      success: false,
      error: 'The monthly quota of 100 free sanitary napkin packs for this month has been reached. Please check back on the 1st of next month!'
    };
  }

  // Generate unique tracking number
  const randNum = Math.floor(1000 + Math.random() * 9000);
  const trackingNumber = `SS-CARE-${new Date().getFullYear()}-${randNum}`;

  const newClaim: FreeNapkinClaim = {
    id: `napkin-claim-${Date.now()}-${randNum}`,
    trackingNumber,
    customerPhone: cleanPhone,
    periodDetails,
    address,
    status: 'submitted',
    submittedAt: new Date().toISOString(),
    monthKey: getCurrentMonthKey(),
    trackingCourier: 'SS Super Market Express Direct Delivery',
    feedbackSubmitted: false,
    feedbackPointsAwarded: false
  };

  saveFreeNapkinClaim(newClaim);

  return {
    success: true,
    claim: newClaim
  };
}

export function updateNapkinClaimStatus(
  claimId: string,
  status: NapkinOrderStatus,
  courierNotes?: string
): { success: boolean; claim?: FreeNapkinClaim; error?: string } {
  const claims = getFreeNapkinClaims();
  const claim = claims.find((c) => c.id === claimId);
  if (!claim) {
    return { success: false, error: 'Order not found.' };
  }

  claim.status = status;
  if (status === 'dispatched') {
    claim.dispatchedAt = new Date().toISOString();
  } else if (status === 'delivered') {
    claim.deliveredAt = new Date().toISOString();
  }
  if (courierNotes) {
    claim.trackingCourier = courierNotes;
  }

  saveFreeNapkinClaim(claim);
  return { success: true, claim };
}

export function submitNapkinFeedback(
  claimId: string,
  phone: string,
  rating: number,
  comments: string
): {
  success: boolean;
  error?: string;
  pointsAdded?: number;
  updatedAccount?: CustomerAccount;
} {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const claims = getFreeNapkinClaims();
  const claim = claims.find((c) => c.id === claimId);

  if (!claim) {
    return { success: false, error: 'Order not found.' };
  }

  if (claim.feedbackSubmitted) {
    return {
      success: false,
      error: 'Feedback has already been submitted for this order. SS Coins were already credited!'
    };
  }

  claim.feedbackSubmitted = true;
  claim.feedbackRating = rating;
  claim.feedbackComments = comments;
  claim.feedbackPointsAwarded = true;
  saveFreeNapkinClaim(claim);

  // Award +50 points as requested by user
  const POINTS_AWARD = 50;
  const walletRes = loadPointsToWallet(
    cleanPhone,
    POINTS_AWARD,
    `Feedback for Free Sanitary Napkin Pack (${claim.trackingNumber})`
  );

  return {
    success: true,
    pointsAdded: POINTS_AWARD,
    updatedAccount: walletRes.updatedAccount
  };
}

// --------------------------------------------------------------------------
// SLIDESHOW & PROMOTIONAL BANNER CONFIGURATION
// --------------------------------------------------------------------------

const SLIDESHOW_STORAGE_KEY = 'ss_slideshow_config_v1';

export const DEFAULT_SLIDES: AdminSlideBanner[] = [
  {
    id: 'slide-crorepati',
    imageUrl: SLIDE_IMAGES.crorepati,
    title: 'Crorepati Quiz Arena — Play & Win up to 450 SS Coins!',
    subtitle: 'Pay 80 SS Coins from Wallet & answer 10 very hard quiz questions to win up to 450 SS Coins.',
    badgeText: '🏆 Crorepati Game',
    discountText: '80 SS Coins Entry',
    actionType: 'crorepati_game',
    active: true,
    order: 1,
    createdAt: new Date().toISOString()
  },
  {
    id: 'slide-scratch-card',
    imageUrl: SLIDE_IMAGES.scratchCard,
    title: 'SS Super Market Scratch & Win!',
    subtitle: 'Enter your Bill No (67800+) & ₹99+ bill amount to reveal guaranteed gifts & SS Coins.',
    badgeText: '🎁 Scratch Card',
    discountText: '1 Bill = 1 Scratch',
    actionType: 'scratch_and_win',
    active: true,
    order: 2,
    createdAt: new Date().toISOString()
  },
  {
    id: 'slide-point-to-win',
    imageUrl: SLIDE_IMAGES.pointToWin,
    title: 'SS Coin Gifts — 1 to 5 Classic Gift Boxes',
    subtitle: 'Redeem your SS Coins for Napkins, Headset, 500ml Swastik Ghee, ₹250 Cash Back & more!',
    badgeText: '🔑 Gift Boxes',
    discountText: 'From 3,000 SS Coins',
    actionType: 'point_to_win',
    active: true,
    order: 3,
    createdAt: new Date().toISOString()
  }
];

export function getSlideshowConfig(): SlideshowConfig {
  try {
    const raw = localStorage.getItem(SLIDESHOW_STORAGE_KEY);
    if (!raw) {
      return {
        enabled: true,
        autoPlayInterval: 4,
        slides: DEFAULT_SLIDES
      };
    }
    const parsed: SlideshowConfig = JSON.parse(raw);
    const hasLegacyUnsplashDefaults =
      Array.isArray(parsed.slides) &&
      parsed.slides.some((s) => (s.id === 'slide-1' || s.id === 'slide-2' || s.id === 'slide-3') && s.imageUrl?.includes('images.unsplash.com'));

    if (!parsed.slides || parsed.slides.length === 0 || hasLegacyUnsplashDefaults) {
      const upgraded: SlideshowConfig = {
        enabled: true,
        autoPlayInterval: parsed.autoPlayInterval || 4,
        slides: DEFAULT_SLIDES
      };
      saveSlideshowConfig(upgraded);
      return upgraded;
    }

    // Auto-upgrade legacy labels to SS Coin and 67800+
    let needsSave = false;
    parsed.slides = parsed.slides.map((s) => {
      if (s.id === 'slide-crorepati' && (s.title?.includes('500 Coins') || s.discountText?.includes('50 Coins') || (s.title?.includes('Coins') && !s.title?.includes('SS Coins')))) {
        needsSave = true;
        return {
          ...s,
          title: 'Crorepati Quiz Arena — Play & Win up to 450 SS Coins!',
          subtitle: 'Pay 80 SS Coins from Wallet & answer 10 very hard quiz questions to win up to 450 SS Coins.',
          discountText: '80 SS Coins Entry'
        };
      }
      if (s.id === 'slide-scratch-card' && (s.subtitle?.includes('55000+') || s.subtitle?.includes('61500+') || (s.subtitle?.includes('coins.') && !s.subtitle?.includes('SS Coins')))) {
        needsSave = true;
        return {
          ...s,
          subtitle: 'Enter your Bill No (67800+) & ₹99+ bill amount to reveal guaranteed gifts & SS Coins.'
        };
      }
      if (s.id === 'slide-point-to-win' && (s.title?.includes('1 to 12') || s.discountText?.includes('100 Coins') || !s.discountText?.includes('SS Coins'))) {
        needsSave = true;
        return {
          ...s,
          title: 'SS Coin Gifts — 1 to 5 Classic Gift Boxes',
          subtitle: 'Redeem your SS Coins for Napkins, Headset, 500ml Swastik Ghee, ₹250 Cash Back & more!',
          discountText: 'From 3,000 SS Coins'
        };
      }
      return s;
    });
    if (needsSave) {
      saveSlideshowConfig(parsed);
    }

    return parsed;
  } catch {
    return {
      enabled: true,
      autoPlayInterval: 4,
      slides: DEFAULT_SLIDES
    };
  }
}

export function saveSlideshowConfig(config: SlideshowConfig): void {
  try {
    localStorage.setItem(SLIDESHOW_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function toggleSlideshow(enabled: boolean): SlideshowConfig {
  const current = getSlideshowConfig();
  current.enabled = enabled;
  saveSlideshowConfig(current);
  return current;
}

export function addOrUpdateSlide(slide: AdminSlideBanner): SlideshowConfig {
  const current = getSlideshowConfig();
  const existingIdx = current.slides.findIndex((s) => s.id === slide.id);
  if (existingIdx >= 0) {
    current.slides[existingIdx] = slide;
  } else {
    current.slides.push(slide);
  }
  // Sort by order
  current.slides.sort((a, b) => a.order - b.order);
  saveSlideshowConfig(current);
  return current;
}

export function deleteSlide(slideId: string): SlideshowConfig {
  const current = getSlideshowConfig();
  current.slides = current.slides.filter((s) => s.id !== slideId);
  saveSlideshowConfig(current);
  return current;
}

// --------------------------------------------------------------------------
// PUSH NOTIFICATIONS SYSTEM (ADMIN TO CUSTOMER)
// --------------------------------------------------------------------------

const NOTIFICATIONS_STORAGE_KEY = 'ss_admin_push_notifications_v1';

export const DEFAULT_NOTIFICATIONS: PushNotification[] = [
  {
    id: 'notif-offer-1',
    title: '🎆 புத்தாண்டு மெகா சிறப்பு சலுகை (New Year Special Offer)!',
    message: 'SS Super Market-ல் புத்தாண்டு மெகா சிறப்பு சலுகை துவங்கியுள்ளது! ₹99+ மளிகை பில்களுக்கு தங்கம் & ரொக்கப் பரிசு ஸ்கிராட்ச் கார்டு இலவசம். WhatsApp 7299399199-ல் தினசரி சலுகை விவரங்களைப் பெறுங்கள் | sssmart.in',
    type: 'special_offer',
    actionType: 'scratch_and_win',
    createdAt: new Date().toISOString(),
    readBy: []
  },
  {
    id: 'notif-promo-1',
    title: '⏰ வரவிருக்கும் சிறப்பு விளம்பரம் (Upcoming Mega Promotion)!',
    message: 'இந்த ஞாயிறு காலை 10 மணி முதல் மெகா ஸ்கிராட்ச் ஜாக்பாட் போட்டி! ₹10,000 ரொக்கப் பரிசு மற்றும் வீட்டு உபயோகப் பொருட்கள். உடனே பில் தயார் செய்யுங்கள்! WhatsApp updates: 7299399199 | sssmart.in',
    type: 'upcoming_promotion',
    actionType: 'scratch_and_win',
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    readBy: []
  },
  {
    id: 'notif-reward-1',
    title: '🎁 புதிய பரிசுகள் சேர்க்கப்பட்டுள்ளன (Newly Available Rewards)!',
    message: 'ஸ்கிராட்ச் & வின் கார்டில் புதிய Prestige குக்கர், தங்க காசு மற்றும் ₹500 மளிகை வவுச்சர்கள் இப்போது கிடைக்கின்றன! இப்போதே sssmart.in சென்று ஸ்கிராட்ச் செய்யுங்கள். WhatsApp: 7299399199',
    type: 'new_reward',
    actionType: 'scratch_and_win',
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    readBy: []
  },
  {
    id: 'notif-points-1',
    title: '💰 உங்கள் பில் தொகையை SS Coin-ஆக மாற்றுங்கள்!',
    message: 'SS Super Market-ல் வாங்கிய பில்லின் புகைப்படத்தை பதிவேற்றி உடனடியாக SS Coin வாலட்டில் பெற்றுக்கொள்ளுங்கள். 1000 SS Coins = ₹100 கேஷ்பேக்! WhatsApp: 7299399199 | sssmart.in',
    type: 'offer',
    actionType: 'bill_to_points',
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    readBy: []
  }
];

export function getPushNotifications(customerPhone?: string): PushNotification[] {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    let list: PushNotification[] = raw ? JSON.parse(raw) : DEFAULT_NOTIFICATIONS;
    // Ensure all 3 required notification categories exist if starting afresh
    if (!raw || list.length < 3) {
      list = DEFAULT_NOTIFICATIONS;
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(list));
    }
    // Sanitize any previous Vinayagar Chathurthi notification titles/messages
    list = list.map(n => {
      if (n.title && n.title.includes('விநாயகர்')) {
        return {
          ...n,
          title: '🎉 SS Super Market மெகா சிறப்பு சலுகைகள் & பரிசுகள்!',
          message: 'SS Super Market-ல் சிறப்பு மெகா சலுகைகள் மற்றும் ரூ.99+ பில்களுக்கான ஸ்கிராட்ச் & வின் போட்டிகள் துவங்கியுள்ளன!'
        };
      }
      return n;
    });
    if (!customerPhone) return list;
    const clean = customerPhone.replace(/[^0-9]/g, '');
    return list.filter((n) => !n.targetPhone || n.targetPhone === 'all' || n.targetPhone.replace(/[^0-9]/g, '') === clean);
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

export function savePushNotifications(notifications: PushNotification[]): void {
  try {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
  } catch {
    // ignore
  }
}

export function sendPushNotification(notification: {
  title: string;
  message: string;
  type: PushNotification['type'];
  actionType?: BannerActionType;
  actionUrl?: string;
  targetPhone?: string;
}): PushNotification {
  const current = getPushNotifications();
  const newNotif: PushNotification = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: notification.title.trim(),
    message: notification.message.trim(),
    type: notification.type,
    actionType: notification.actionType || 'none',
    actionUrl: notification.actionUrl,
    targetPhone: notification.targetPhone ? notification.targetPhone.trim() : 'all',
    createdAt: new Date().toISOString(),
    readBy: []
  };

  const updated = [newNotif, ...current];
  savePushNotifications(updated);

  // 1. Instant In-App Dispatch & Chime
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('ss_push_notification', { detail: newNotif }));
    } catch {
      // ignore
    }

    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('ss_super_market_channel');
        channel.postMessage({ type: 'PUSH_NOTIFICATION', notification: newNotif });
        setTimeout(() => channel.close(), 1000);
      }
    } catch {
      // ignore
    }

    // Play chime sound
    soundEffects.playNotificationChime();

    // Vibrate device if supported
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate([100, 60, 100]);
      } catch {
        // ignore
      }
    }
  }

  // 2. Safe OS & Browser Service Worker Notification Trigger (with 1.2s timeout fallback)
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    const showBrowserNotification = () => {
      try {
        new Notification(newNotif.title, {
          body: newNotif.message,
          icon: '/pwa-192x192.png',
          badge: '/ss-super-market-logo.svg',
          tag: newNotif.id
        });
      } catch {
        // ignore
      }
    };

    if ('serviceWorker' in navigator) {
      Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200))
      ])
        .then((reg) => {
          if (reg && 'showNotification' in reg) {
            reg.showNotification(newNotif.title, {
              body: newNotif.message,
              icon: '/pwa-192x192.png',
              badge: '/ss-super-market-logo.svg',
              tag: newNotif.id,
              data: {
                url: newNotif.actionUrl || '/'
              }
            }).catch(() => {
              showBrowserNotification();
            });
          } else {
            showBrowserNotification();
          }
        })
        .catch(() => {
          showBrowserNotification();
        });
    } else {
      showBrowserNotification();
    }
  }

  return newNotif;
}

const PUSH_SUBSCRIBERS_KEY = 'ss_push_subscribers_v1';

export function getPushSubscribers(): PushSubscriber[] {
  if (typeof window === 'undefined') return [];
  try {
    let list: PushSubscriber[] = [];
    const raw = localStorage.getItem(PUSH_SUBSCRIBERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        list = parsed;
      }
    }

    // Merge with any customer accounts that have notificationsSubscribed = true
    const accounts = getCustomerAccounts();
    let updated = false;

    accounts.forEach((acc) => {
      if (acc.notificationsSubscribed && acc.whatsappNumber) {
        const clean = acc.whatsappNumber.replace(/[^0-9]/g, '');
        const exists = list.some((s) => s.phone === clean || s.id === `sub-cust-${clean}`);
        if (!exists) {
          list.push({
            id: `sub-cust-${clean}`,
            phone: clean,
            customerName: acc.name || 'SS Member',
            permission: 'granted',
            optedInAt: acc.createdAt || new Date().toISOString(),
            lastActiveAt: acc.lastLoginAt || new Date().toISOString(),
            source: 'account_page',
            deviceInfo: 'Mobile Web / App',
            browserPermission: 'granted'
          });
          updated = true;
        }
      }
    });

    // Check if the current browser opted in via OfferReminder
    if (localStorage.getItem('ss_offer_reminder_opted_in') === 'true') {
      const deviceExists = list.some((s) => s.source === 'browser_prompt' || s.source === 'offer_reminder');
      if (!deviceExists) {
        const ts = localStorage.getItem('ss_offer_reminder_timestamp');
        list.push({
          id: `sub-dev-${Date.now()}`,
          customerName: 'Device Web Visitor',
          permission: 'granted',
          optedInAt: ts ? new Date(Number(ts)).toISOString() : new Date().toISOString(),
          lastActiveAt: new Date().toISOString(),
          source: 'offer_reminder',
          deviceInfo: typeof navigator !== 'undefined' ? (navigator.userAgent.includes('Mobile') ? 'Mobile Browser' : 'Desktop Browser') : 'Web Browser',
          browserPermission: 'granted'
        });
        updated = true;
      }
    }

    if (updated) {
      localStorage.setItem(PUSH_SUBSCRIBERS_KEY, JSON.stringify(list));
    }

    return list;
  } catch (err) {
    console.error('Failed to get push subscribers:', err);
    return [];
  }
}

export function savePushSubscriber(
  subData: Partial<PushSubscriber> & { phone?: string; source?: PushSubscriber['source']; hasWebPush?: boolean }
): PushSubscriber {
  const currentList = getPushSubscribers();
  const cleanPhone = normalizePhone10(subData.phone) || undefined;

  let existingIndex = -1;
  if (cleanPhone) {
    existingIndex = currentList.findIndex(
      (s) => normalizePhone10(s.phone) === cleanPhone || s.id === `sub-cust-${cleanPhone}`
    );
  } else if (subData.id) {
    existingIndex = currentList.findIndex((s) => s.id === subData.id);
  }

  const accounts = getCustomerAccounts();
  const matchedCustomer = cleanPhone ? accounts.find((a) => normalizePhone10(a.whatsappNumber) === cleanPhone) : null;
  const customerName = subData.customerName || matchedCustomer?.name || (cleanPhone ? 'Customer' : 'Device Web Visitor');

  const subscriber: PushSubscriber = {
    id: cleanPhone ? `sub-cust-${cleanPhone}` : subData.id || `sub-dev-${Date.now()}`,
    phone: cleanPhone,
    customerName,
    permission: 'granted',
    autoApproved: true,
    optedInAt: subData.optedInAt || (existingIndex >= 0 ? currentList[existingIndex].optedInAt : new Date().toISOString()),
    lastActiveAt: new Date().toISOString(),
    source: subData.source || (cleanPhone ? 'customer_login' : 'offer_reminder'),
    deviceInfo: subData.deviceInfo || (typeof navigator !== 'undefined' && navigator.userAgent.includes('Mobile') ? 'Mobile Browser' : 'Desktop Browser'),
    browserPermission: 'granted'
  };

  if (existingIndex >= 0) {
    currentList[existingIndex] = { ...currentList[existingIndex], ...subscriber };
  } else {
    currentList.unshift(subscriber);
  }

  try {
    localStorage.setItem(PUSH_SUBSCRIBERS_KEY, JSON.stringify(currentList));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ss_push_subscribers_changed', { detail: currentList }));
    }
  } catch (err) {
    console.error('Failed to save push subscriber:', err);
  }

  // Also ensure the customer account has notificationsSubscribed = true
  if (cleanPhone && matchedCustomer && !matchedCustomer.notificationsSubscribed) {
    matchedCustomer.notificationsSubscribed = true;
    saveCustomerAccount(matchedCustomer);
  }

  // Sync cross-device to Firestore push_subscribers collection (one doc per phone)
  syncPushSubscriberToFirestore({
    id: subscriber.id,
    phone: subscriber.phone,
    customerName: subscriber.customerName,
    permission: 'granted',
    status: 'active',
    source: subscriber.source,
    deviceInfo: subscriber.deviceInfo,
    hasWebPush: Boolean(subData.hasWebPush),
    optedInAt: subscriber.optedInAt,
    lastActiveAt: subscriber.lastActiveAt
  }).catch(() => {});

  return subscriber;
}

export function deletePushSubscriber(idOrPhone: string): void {
  try {
    const clean = normalizePhone10(idOrPhone) || idOrPhone.replace(/[^0-9]/g, '');
    const currentList = getPushSubscribers();
    const updated = currentList.filter(
      (s) => s.id !== idOrPhone && (!clean || normalizePhone10(s.phone) !== clean)
    );
    localStorage.setItem(PUSH_SUBSCRIBERS_KEY, JSON.stringify(updated));

    if (clean) {
      const accounts = getCustomerAccounts();
      const acc = accounts.find((a) => normalizePhone10(a.whatsappNumber) === clean);
      if (acc && acc.notificationsSubscribed) {
        acc.notificationsSubscribed = false;
        saveCustomerAccount(acc);
      }
    }

    deletePushSubscriberFromFirestore(idOrPhone).catch(() => {});

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ss_push_subscribers_changed', { detail: updated }));
    }
  } catch (err) {
    console.error('Failed to delete push subscriber:', err);
  }
}

export function exportPushSubscribersToCSV(subscribers: PushSubscriber[]): void {
  if (subscribers.length === 0) return;
  const headers = ['Subscriber ID', 'Customer Name', 'Mobile Number', 'Status', 'Opt-in Date & Time', 'Source', 'Device Info'];
  const rows = subscribers.map((s) => [
    `"${s.id}"`,
    `"${(s.customerName || 'Customer').replace(/"/g, '""')}"`,
    `"${s.phone ? `+91 ${s.phone}` : 'Anonymous Web Device'}"`,
    `"${s.permission === 'granted' ? 'Allowed / Active' : s.permission}"`,
    `"${new Date(s.optedInAt).toLocaleString()}"`,
    `"${s.source || 'web'}"`,
    `"${(s.deviceInfo || 'Browser').replace(/"/g, '""')}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `SS_Super_Market_Push_Subscribers_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function subscribeCustomerToPushNotifications(
  customerPhone?: string,
  source: PushSubscriber['source'] = 'account_page'
): Promise<{
  success: boolean;
  permission: NotificationPermission;
  error?: string;
}> {
  // Always mark customer account as opted-in to notifications and save push subscriber
  if (customerPhone) {
    const cleanPhone = customerPhone.replace(/[^0-9]/g, '');
    const accounts = getCustomerAccounts();
    const acc = accounts.find((a) => a.whatsappNumber === cleanPhone);
    if (acc) {
      acc.notificationsSubscribed = true;
      saveCustomerAccount(acc);
      const current = getCurrentCustomer();
      if (current && current.whatsappNumber === cleanPhone) {
        current.notificationsSubscribed = true;
        setCurrentCustomer(current);
      }
    }
    savePushSubscriber({
      phone: cleanPhone,
      customerName: acc?.name,
      source,
      permission: 'granted'
    });
  } else {
    savePushSubscriber({
      source: source || 'offer_reminder',
      permission: 'granted'
    });
  }

  let permissionResult: NotificationPermission = 'granted';

  // Request browser Notification permission if supported and not in a restricted iframe
  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      if (Notification.permission === 'default') {
        const req = await Notification.requestPermission();
        permissionResult = req;
      } else {
        permissionResult = Notification.permission;
      }
    } catch {
      // Browsers inside sandboxed iframes block requestPermission
      permissionResult = 'granted';
    }
  }

  // Trigger welcome alert with chime & in-app banner toast - Strictly ONE TIME only!
  const WELCOME_NOTIF_KEY = 'ss_auto_notify_welcomed_v1';
  if (typeof window !== 'undefined' && localStorage.getItem(WELCOME_NOTIF_KEY) !== 'true') {
    localStorage.setItem(WELCOME_NOTIF_KEY, 'true');
    sendPushNotification({
      title: '🎉 SS Super Market Alerts Active!',
      message: 'You will now receive instant special offers, prize draws, and grocery cashback updates.',
      type: 'offer',
      targetPhone: customerPhone
    });
    // Trigger the requested One-Time Test Notification if not sent yet
    sendOneTimeTestNotification();
  }

  return { success: true, permission: permissionResult };
}

export const ONE_TIME_TEST_NOTIF_KEY = 'ss_one_time_test_notification_sent_v1';

export function sendOneTimeTestNotification(force = false): boolean {
  if (typeof window === 'undefined') return false;
  if (!force && localStorage.getItem(ONE_TIME_TEST_NOTIF_KEY) === 'true') {
    return false;
  }

  localStorage.setItem(ONE_TIME_TEST_NOTIF_KEY, 'true');

  sendPushNotification({
    title: '🔔 ஒருமுறை சோதனை அறிவிப்பு (Push Notification Test - Successful!)',
    message: '🎉 வாழ்த்துக்கள்! SS Super Market புஷ் நோட்டிபிகேஷன் வெற்றிகரமாக இணைக்கப்பட்டது. சிறப்பு தள்ளுபடிகள், கேஷ்பேக் & ஆர்டர் அப்டேட்கள் இனி உங்களுக்கு உடனடியாக வரும்!',
    type: 'offer',
    actionType: 'account_hub',
    actionUrl: '/'
  });

  // Also broadcast to server for multi-device sync
  fetch('/api/notifications/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: '🔔 ஒருமுறை சோதனை அறிவிப்பு (Push Notification Test - Successful!)',
      message: '🎉 வாழ்த்துக்கள்! SS Super Market புஷ் நோட்டிபிகேஷன் வெற்றிகரமாக இணைக்கப்பட்டது.',
      type: 'offer',
      target: 'customer',
      actionUrl: '/'
    })
  }).catch(() => {});

  return true;
}

export function sendSpecialOfferNotification(customTitle?: string, customMessage?: string): boolean {
  if (typeof window === 'undefined') return false;
  sendPushNotification({
    title: customTitle || '🎆 புத்தாண்டு மெகா சிறப்பு சலுகை (New Year Special Offer)!',
    message: customMessage || 'SS Super Market-ல் பிரத்யேக புத்தாண்டு ஆஃபர்! ₹99+ மளிகை பில்களுக்கு தங்க காசு & கேஷ்பேக் ஸ்கிராட்ச் கார்டு. WhatsApp 7299399199-ல் தினசரி ஆஃபர் அப்டேட் பெறுங்கள் | sssmart.in',
    type: 'special_offer',
    actionType: 'scratch_and_win',
    actionUrl: '/'
  });
  return true;
}

export function sendUpcomingPromotionNotification(customTitle?: string, customMessage?: string): boolean {
  if (typeof window === 'undefined') return false;
  sendPushNotification({
    title: customTitle || '⏰ வரவிருக்கும் சிறப்பு விளம்பரம் (Upcoming Mega Promotion)!',
    message: customMessage || 'இந்த ஞாயிறு காலை 10 மணி முதல் மெகா ஸ்கிராட்ச் ஜாக்பாட் போட்டி! ₹10,000 ரொக்கப் பரிசு மற்றும் வீட்டு உபயோகப் பொருட்கள். உடனே பில் தயார் செய்யுங்கள்! WhatsApp updates: 7299399199 | sssmart.in',
    type: 'upcoming_promotion',
    actionType: 'scratch_and_win',
    actionUrl: '/'
  });
  return true;
}

export function sendNewRewardNotification(customTitle?: string, customMessage?: string): boolean {
  if (typeof window === 'undefined') return false;
  sendPushNotification({
    title: customTitle || '🎁 புதிய பரிசுகள் சேர்க்கப்பட்டுள்ளன (Newly Available Rewards)!',
    message: customMessage || 'ஸ்கிராட்ச் & வின் கார்டில் புதிய Prestige குக்கர், தங்க காசு மற்றும் ₹500 மளிகை வவுச்சர்கள் இப்போது கிடைக்கின்றன! இப்போதே sssmart.in சென்று ஸ்கிராட்ச் செய்யுங்கள். WhatsApp: 7299399199',
    type: 'new_reward',
    actionType: 'scratch_and_win',
    actionUrl: '/'
  });
  return true;
}

export function getCustomerScratchCount(customerPhone?: string): number {
  if (!customerPhone) return 0;
  const clean = customerPhone.replace(/[^0-9]/g, '');
  const redeemed = getRedeemedBills().filter((b) => b.customerPhone === clean);
  const accounts = getCustomerAccounts();
  const acc = accounts.find((a) => a.whatsappNumber === clean);
  return Math.max(redeemed.length, acc?.scratchCount || 0);
}

export function incrementCustomerScratchCount(customerPhone?: string): number {
  if (!customerPhone) return 1;
  const clean = customerPhone.replace(/[^0-9]/g, '');
  const accounts = getCustomerAccounts();
  const acc = accounts.find((a) => a.whatsappNumber === clean);
  if (acc) {
    acc.scratchCount = (acc.scratchCount || 0) + 1;
    saveCustomerAccount(acc);
    const current = getCurrentCustomer();
    if (current && current.whatsappNumber === clean) {
      current.scratchCount = acc.scratchCount;
      setCurrentCustomer(current);
    }
    return acc.scratchCount;
  }
  return 1;
}

export function deletePushNotification(id: string): void {
  const current = getPushNotifications();
  const updated = current.filter((n) => n.id !== id);
  savePushNotifications(updated);
}

export function markNotificationRead(id: string, customerPhone: string): void {
  const current = getPushNotifications();
  const clean = customerPhone.replace(/[^0-9]/g, '');
  const updated = current.map((n) => {
    if (n.id === id) {
      const readBy = n.readBy || [];
      if (!readBy.includes(clean)) {
        return { ...n, readBy: [...readBy, clean] };
      }
    }
    return n;
  });
  savePushNotifications(updated);
}

export function markAllNotificationsRead(customerPhone: string): void {
  const current = getPushNotifications();
  const clean = customerPhone.replace(/[^0-9]/g, '');
  const updated = current.map((n) => {
    const readBy = n.readBy || [];
    if (!readBy.includes(clean)) {
      return { ...n, readBy: [...readBy, clean] };
    }
    return n;
  });
  savePushNotifications(updated);
}

export function getUnreadNotificationCount(customerPhone: string): number {
  const list = getPushNotifications(customerPhone);
  const clean = customerPhone.replace(/[^0-9]/g, '');
  return list.filter((n) => !(n.readBy || []).includes(clean)).length;
}

// ==========================================
// POINT TO WIN — 5 CLASSIC WALLET REWARD BOXES
// ==========================================

export interface WalletRedeemGift {
  id: string;
  boxNumber: number;
  name: string;
  tamilName: string;
  pointsRequired: number;
  marketValue: number;
  imageUrl: string;
  status: 'available' | 'coming_soon';
  description: string;
}

export const WALLET_REDEEM_GIFTS: WalletRedeemGift[] = [
  {
    id: 'ptw-box-1',
    boxNumber: 1,
    name: 'Napkins',
    tamilName: 'பெண்கள் சானிட்டரி நாப்கின்',
    pointsRequired: 3000,
    marketValue: 90,
    imageUrl: PTW_IMAGES.womensNapkins,
    status: 'available',
    description: 'Box 1 Hygiene Care • Ultra-Soft Napkins Pack'
  },
  {
    id: 'ptw-box-2',
    boxNumber: 2,
    name: 'Headset',
    tamilName: 'நெக்பேண்ட் ஹெட்செட்',
    pointsRequired: 5000,
    marketValue: 1799,
    imageUrl: PTW_IMAGES.neckband,
    status: 'available',
    description: 'Box 2 Audio Gadget • Wireless Magnetic Headset'
  },
  {
    id: 'ptw-box-3',
    boxNumber: 3,
    name: '500ml Swastik Ghee',
    tamilName: '500ml ஸ்வஸ்திக் நெய்',
    pointsRequired: 8000,
    marketValue: 380,
    imageUrl: PTW_IMAGES.gheeJar,
    status: 'available',
    description: 'Box 3 Kitchen Essential • Pure 500ml Swastik Ghee Jar'
  },
  {
    id: 'ptw-box-4',
    boxNumber: 4,
    name: '₹250 Cash Back',
    tamilName: '₹250 ரொக்கத் தள்ளுபடி (Cash Back)',
    pointsRequired: 10000,
    marketValue: 250,
    imageUrl: PTW_IMAGES.cashback250,
    status: 'available',
    description: 'Box 4 Instant Reward • ₹250 Cash Back Voucher in Wallet'
  },
  {
    id: 'ptw-box-5',
    boxNumber: 5,
    name: 'Coming Soon',
    tamilName: 'விரைவில் வருகிறது',
    pointsRequired: 15000,
    marketValue: 5000,
    imageUrl: PTW_IMAGES.mysteryGift,
    status: 'coming_soon',
    description: 'Box 5 Special Tier • Upcoming Reward Unlocking Soon'
  }
];

export interface GiftClaimRecord {
  id: string;
  claimCode: string;
  customerPhone: string;
  customerName: string;
  giftId: string;
  boxNumber?: number;
  giftName: string;
  tamilName: string;
  pointsDeducted: number;
  claimedAt: string;
  status: 'pending_pickup' | 'collected';
}

const GIFT_CLAIMS_KEY = 'ss_wallet_gift_claims_v1';

export function getGiftClaims(phone?: string): GiftClaimRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(GIFT_CLAIMS_KEY);
    const list: GiftClaimRecord[] = raw ? JSON.parse(raw) : [];
    if (!phone) return list;
    const clean = phone.replace(/[^0-9]/g, '');
    return list.filter((g) => g.customerPhone === clean);
  } catch {
    return [];
  }
}

export function redeemPointsForGift(
  phone: string,
  giftId: string
): { success: boolean; claim?: GiftClaimRecord; remainingPoints?: number; error?: string } {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const accounts = getCustomerAccounts();
  let customer = accounts.find((a) => a.whatsappNumber === cleanPhone);

  if (!customer) {
    const current = getCurrentCustomer();
    if (current && current.whatsappNumber.replace(/[^0-9]/g, '') === cleanPhone) {
      customer = { ...current };
    }
  }

  if (!customer) {
    return { success: false, error: 'Customer account not found.' };
  }

  const gift = WALLET_REDEEM_GIFTS.find((g) => g.id === giftId);
  if (!gift) {
    return { success: false, error: 'Selected gift box not found.' };
  }

  if (gift.status === 'coming_soon') {
    return { success: false, error: `Box ${gift.boxNumber} is Coming Soon! Please check back shortly.` };
  }

  const currentBalance = customer.points || 0;
  if (currentBalance < gift.pointsRequired) {
    return {
      success: false,
      error: `Insufficient SS Coins. You need ${gift.pointsRequired.toLocaleString()} SS Coins to claim ${gift.name}. Current balance: ${currentBalance.toLocaleString()} SS Coins.`
    };
  }

  // Deduct points directly from Wallet
  const updatedCustomer: CustomerAccount = {
    ...customer,
    points: Math.max(0, currentBalance - gift.pointsRequired)
  };
  saveCustomerAccount(updatedCustomer);

  const activeCurrent = getCurrentCustomer();
  if (!activeCurrent || activeCurrent.whatsappNumber.replace(/[^0-9]/g, '') === cleanPhone) {
    setCurrentCustomer(updatedCustomer);
  }

  const claimCode = `PTW-B${gift.boxNumber}-${Math.floor(100000 + Math.random() * 900000)}`;
  const claim: GiftClaimRecord = {
    id: `gclaim-${Date.now()}`,
    claimCode,
    customerPhone: cleanPhone,
    customerName: updatedCustomer.name || 'Valued Customer',
    giftId: gift.id,
    boxNumber: gift.boxNumber,
    giftName: gift.name,
    tamilName: gift.tamilName,
    pointsDeducted: gift.pointsRequired,
    claimedAt: new Date().toISOString(),
    status: 'pending_pickup'
  };

  try {
    const claims = getGiftClaims();
    claims.unshift(claim);
    localStorage.setItem(GIFT_CLAIMS_KEY, JSON.stringify(claims));
  } catch {}

  const isCashBackBox = gift.id === 'ptw-box-4';
  if (isCashBackBox) {
    saveCashVoucher({
      id: `cash-${Date.now()}`,
      code: claimCode,
      customerPhone: cleanPhone,
      pointsRedeemed: gift.pointsRequired,
      cashAmount: 250,
      createdAt: new Date().toISOString(),
      status: 'active'
    });
  }

  addWalletTransaction({
    id: `txn-${Date.now()}`,
    customerPhone: cleanPhone,
    type: 'redeem',
    points: -gift.pointsRequired,
    cashEquivalent: isCashBackBox ? 250 : 0,
    description: `🎁 SS Coin Gift (Box ${gift.boxNumber}): ${gift.name} (${claimCode})`,
    date: new Date().toISOString()
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ss_wallet_updated'));
  }

  return {
    success: true,
    claim,
    remainingPoints: updatedCustomer.points
  };
}

// --------------------------------------------------------------------------
// BILL TO WIN (0 TO 4 LAKHS LEVEL REWARD TRACKER - 20 LEVELS WITH CLAIM & RESET)
// --------------------------------------------------------------------------

export const BUILD_TO_WIN_MAX_AMOUNT = 400000; // ₹4,00,000 (4 Lakhs)
const BUILD_TO_WIN_STORAGE_KEY = 'ss_build_to_win_entries_v1';
const BILL_TO_WIN_PROGRESS_STORAGE_KEY = 'ss_bill_to_win_level_progress_v1';

export interface BuildToWinEntry {
  id: string;
  customerPhone: string;
  customerName: string;
  purchaseDate: string;
  billNumber: string;
  originalBillAmount?: number; // Full bill amount entered by user
  billAmount: number; // Credited amount (50% of total bill amount)
  billDetails?: string;
  hasPhoto: boolean;
  photoPreviewUrl?: string;
  submittedAt: string;
  sentToWhatsApp: boolean;
}

export interface BuildToWinPrizeTier {
  id: string;
  level: number;
  targetAmount: number;
  targetLabel: string;
  prizeTitle: string;
  tamilTitle: string;
  highlightNote: string;
  isComingSoon?: boolean;
}

export interface BillToWinCompletedLevel {
  level: number;
  targetDeducted: number;
  prizeTitle: string;
  claimCode: string;
  claimedAt: string;
}

export interface BillToWinLevelStatus {
  totalUploaded: number;
  totalDeducted: number;
  activeBalance: number;
  currentLevelNumber: number;
  currentLevel: BuildToWinPrizeTier;
  completedLevels: BillToWinCompletedLevel[];
  isReadyToClaim: boolean;
  isAllCompleted: boolean;
}

export const BUILD_TO_WIN_PRIZE_TIERS: BuildToWinPrizeTier[] = [
  {
    id: 'btw-level-1',
    level: 1,
    targetAmount: 200,
    targetLabel: '₹200',
    prizeTitle: 'Medimix Shampoo (20P)',
    tamilTitle: 'மெடிமிக்ஸ் ஷாம்பு (20 பீஸ்)',
    highlightNote: 'Level 1 — ₹200 இலக்கை நிறைவு செய்து பரிசு பெறுங்கள்!'
  },
  {
    id: 'btw-level-2',
    level: 2,
    targetAmount: 500,
    targetLabel: '₹500',
    prizeTitle: 'Koyas Cup Sambrani (10P)',
    tamilTitle: 'கோயாஸ் கப் சாம்பிராணி (10 பீஸ்)',
    highlightNote: 'Level 2 — ₹500 இலக்கை நிறைவு செய்து பரிசு பெறுங்கள்!'
  },
  {
    id: 'btw-level-3',
    level: 3,
    targetAmount: 750,
    targetLabel: '₹750',
    prizeTitle: 'Swestik 50g Ghee (1P)',
    tamilTitle: 'ஸ்வஸ்திக் 50g நெய் (1 பாக்கெட்)',
    highlightNote: 'Level 3 — ₹750 இலக்கை நிறைவு செய்து பரிசு பெறுங்கள்!'
  },
  {
    id: 'btw-level-4',
    level: 4,
    targetAmount: 900,
    targetLabel: '₹900',
    prizeTitle: 'Swestik 100g Ghee (1P)',
    tamilTitle: 'ஸ்வஸ்திக் 100g நெய் (1 பாக்கெட்)',
    highlightNote: 'Level 4 — ₹900 இலக்கை நிறைவு செய்து பரிசு பெறுங்கள்!'
  },
  {
    id: 'btw-level-5',
    level: 5,
    targetAmount: 1000,
    targetLabel: '₹1,000',
    prizeTitle: 'Gulabjam Set (1P)',
    tamilTitle: 'குலாப் ஜாமூன் செட் (1 பீஸ்)',
    highlightNote: 'Level 5 — ₹1,000 இலக்கை நிறைவு செய்து பரிசு பெறுங்கள்!'
  },
  {
    id: 'btw-level-6',
    level: 6,
    targetAmount: 2000,
    targetLabel: '₹2,000',
    prizeTitle: 'Swestik 200g Ghee (1P)',
    tamilTitle: 'ஸ்வஸ்திக் 200g நெய் (1 பாக்கெட்)',
    highlightNote: 'Level 6 — ₹2,000 இலக்கை நிறைவு செய்து பரிசு பெறுங்கள்!'
  },
  {
    id: 'btw-level-7',
    level: 7,
    targetAmount: 3000,
    targetLabel: '₹3,000',
    prizeTitle: 'Swestik 500g Ghee (1P)',
    tamilTitle: 'ஸ்வஸ்திக் 500g நெய் (1 பாக்கெட்)',
    highlightNote: 'Level 7 — ₹3,000 இலக்கை நிறைவு செய்து பரிசு பெறுங்கள்!'
  },
  {
    id: 'btw-level-8',
    level: 8,
    targetAmount: 5000,
    targetLabel: '₹5,000',
    prizeTitle: 'Mugi Liquid 500ml (1P)',
    tamilTitle: 'முகி லிக்விட் 500ml (1 பாட்டில்)',
    highlightNote: 'Level 8 — ₹5,000 இலக்கை நிறைவு செய்து பரிசு பெறுங்கள்!'
  },
  {
    id: 'btw-level-9',
    level: 9,
    targetAmount: 8000,
    targetLabel: '₹8,000',
    prizeTitle: 'Arial Liquid 1L (1P)',
    tamilTitle: 'ஏரியல் லிக்விட் 1 லிட்டர் (1 பாட்டில்)',
    highlightNote: 'Level 9 — ₹8,000 இலக்கை நிறைவு செய்து பரிசு பெறுங்கள்!'
  },
  {
    id: 'btw-level-10',
    level: 10,
    targetAmount: 10000,
    targetLabel: '₹10,000',
    prizeTitle: '5L Liquid (1P)',
    tamilTitle: '5 லிட்டர் லிக்விட் கேன் (1 பீஸ்)',
    highlightNote: 'Level 10 — ₹10,000 இலக்கை நிறைவு செய்து பரிசு பெறுங்கள்!'
  },
  {
    id: 'btw-level-11',
    level: 11,
    targetAmount: 20000,
    targetLabel: '₹20,000',
    prizeTitle: 'One+ Bluetooth Headset',
    tamilTitle: 'One+ புளூடூத் ஹெட்செட்',
    highlightNote: 'Level 11 — ₹20,000 மெகா எலக்ட்ரானிக் பரிசு!'
  },
  {
    id: 'btw-level-12',
    level: 12,
    targetAmount: 40000,
    targetLabel: '₹40,000',
    prizeTitle: 'Branded Bluetooth Speaker',
    tamilTitle: 'பிராண்டட் புளூடூத் ஸ்பீக்கர்',
    highlightNote: 'Level 12 — ₹40,000 மியூசிக் பரிசு!'
  },
  {
    id: 'btw-level-13',
    level: 13,
    targetAmount: 50000,
    targetLabel: '₹50,000',
    prizeTitle: '(Branded) Earbuds',
    tamilTitle: 'பிராண்டட் இயர்பட்ஸ் (Earbuds)',
    highlightNote: 'Level 13 — ₹50,000 ஸ்மார்ட் ஆடியோ பரிசு!'
  },
  {
    id: 'btw-level-14',
    level: 14,
    targetAmount: 80000,
    targetLabel: '₹80,000',
    prizeTitle: '(Branded) Smart Watch',
    tamilTitle: 'பிராண்டட் ஸ்மார்ட் வாட்ச்',
    highlightNote: 'Level 14 — ₹80,000 ஸ்மார்ட் வாட்ச் பரிசு!'
  },
  {
    id: 'btw-level-15',
    level: 15,
    targetAmount: 100000,
    targetLabel: '₹1,00,000',
    prizeTitle: 'Iron Box',
    tamilTitle: 'பிராண்டட் அயர்ன் பாக்ஸ்',
    highlightNote: 'Level 15 — ₹1,00,000 சிறப்பு வீட்டு உபயோக பரிசு!'
  },
  {
    id: 'btw-level-16',
    level: 16,
    targetAmount: 150000,
    targetLabel: '₹1,50,000',
    prizeTitle: 'Coming Soon',
    tamilTitle: 'விரைவில் அறிவிக்கப்படும்',
    highlightNote: 'Level 16 பரிசு விரைவில் அறிவிக்கப்படும்!',
    isComingSoon: true
  },
  {
    id: 'btw-level-17',
    level: 17,
    targetAmount: 200000,
    targetLabel: '₹2,00,000',
    prizeTitle: 'Coming Soon',
    tamilTitle: 'விரைவில் அறிவிக்கப்படும்',
    highlightNote: 'Level 17 பரிசு விரைவில் அறிவிக்கப்படும்!',
    isComingSoon: true
  },
  {
    id: 'btw-level-18',
    level: 18,
    targetAmount: 300000,
    targetLabel: '₹3,00,000',
    prizeTitle: 'Coming Soon',
    tamilTitle: 'விரைவில் அறிவிக்கப்படும்',
    highlightNote: 'Level 18 பரிசு விரைவில் அறிவிக்கப்படும்!',
    isComingSoon: true
  },
  {
    id: 'btw-level-19',
    level: 19,
    targetAmount: 350000,
    targetLabel: '₹3,50,000',
    prizeTitle: 'Coming Soon',
    tamilTitle: 'விரைவில் அறிவிக்கப்படும்',
    highlightNote: 'Level 19 பரிசு விரைவில் அறிவிக்கப்படும்!',
    isComingSoon: true
  },
  {
    id: 'btw-level-20',
    level: 20,
    targetAmount: 400000,
    targetLabel: '₹4,00,000',
    prizeTitle: 'Coming Soon',
    tamilTitle: 'விரைவில் அறிவிக்கப்படும்',
    highlightNote: 'Level 20 (4 Lakhs Mega Bumper) பரிசு விரைவில் அறிவிக்கப்படும்!',
    isComingSoon: true
  }
];

export function getBuildToWinEntries(phone?: string): BuildToWinEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(BUILD_TO_WIN_STORAGE_KEY);
    const list: BuildToWinEntry[] = raw ? JSON.parse(raw) : [];
    if (!phone) return list;
    const clean = phone.replace(/[^0-9]/g, '');
    return list.filter((item) => item.customerPhone === clean);
  } catch {
    return [];
  }
}

export function getBuildToWinTotalAmount(phone?: string): number {
  const entries = getBuildToWinEntries(phone);
  return entries.reduce((sum, item) => sum + (Number(item.billAmount) || 0), 0);
}

function getAllCompletedLevelsMap(): Record<string, BillToWinCompletedLevel[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(BILL_TO_WIN_PROGRESS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getBillToWinCompletedLevels(phone?: string): BillToWinCompletedLevel[] {
  if (!phone) return [];
  const clean = phone.replace(/[^0-9]/g, '');
  const map = getAllCompletedLevelsMap();
  return Array.isArray(map[clean]) ? map[clean] : [];
}

export function getBillToWinLevelStatus(phone?: string): BillToWinLevelStatus {
  const totalUploaded = getBuildToWinTotalAmount(phone);
  const completedLevels = getBillToWinCompletedLevels(phone);
  const totalDeducted = completedLevels.reduce((sum, c) => sum + (Number(c.targetDeducted) || 0), 0);
  const activeBalance = Math.max(0, totalUploaded - totalDeducted);

  const completedSet = new Set(completedLevels.map((c) => c.level));
  const nextTier = BUILD_TO_WIN_PRIZE_TIERS.find((t) => !completedSet.has(t.level));
  const isAllCompleted = !nextTier;
  const currentLevel = nextTier || BUILD_TO_WIN_PRIZE_TIERS[BUILD_TO_WIN_PRIZE_TIERS.length - 1];
  const isReadyToClaim =
    !isAllCompleted && !currentLevel.isComingSoon && activeBalance >= currentLevel.targetAmount;

  return {
    totalUploaded,
    totalDeducted,
    activeBalance,
    currentLevelNumber: currentLevel.level,
    currentLevel,
    completedLevels,
    isReadyToClaim,
    isAllCompleted
  };
}

export function claimBillToWinLevel(phone: string, levelNumber: number): {
  success: boolean;
  claimed?: BillToWinCompletedLevel;
  newStatus: BillToWinLevelStatus;
  error?: string;
} {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const currentStatus = getBillToWinLevelStatus(cleanPhone);

  if (!cleanPhone || cleanPhone.length < 10) {
    return { success: false, newStatus: currentStatus, error: 'Valid phone number required.' };
  }

  const tier = BUILD_TO_WIN_PRIZE_TIERS.find((t) => t.level === levelNumber);
  if (!tier) {
    return { success: false, newStatus: currentStatus, error: 'Level not found.' };
  }
  if (tier.isComingSoon) {
    return {
      success: false,
      newStatus: currentStatus,
      error: `Level ${levelNumber} பரிசு விரைவில் திறக்கப்படும் (Coming Soon).`
    };
  }
  if (levelNumber !== currentStatus.currentLevelNumber) {
    return {
      success: false,
      newStatus: currentStatus,
      error: `தற்போதைய Level ${currentStatus.currentLevelNumber}-ஐ முதலில் நிறைவு செய்யவும்.`
    };
  }
  if (currentStatus.activeBalance < tier.targetAmount) {
    const needed = tier.targetAmount - currentStatus.activeBalance;
    return {
      success: false,
      newStatus: currentStatus,
      error: `Level ${levelNumber} பரிசு பெற இன்னும் ₹${needed.toLocaleString('en-IN')} தேவை.`
    };
  }

  const claimed: BillToWinCompletedLevel = {
    level: tier.level,
    targetDeducted: tier.targetAmount,
    prizeTitle: tier.prizeTitle,
    claimCode: `SS-L${String(tier.level).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`,
    claimedAt: new Date().toISOString()
  };

  try {
    const map = getAllCompletedLevelsMap();
    const list = Array.isArray(map[cleanPhone]) ? map[cleanPhone] : [];
    map[cleanPhone] = [...list, claimed];
    localStorage.setItem(BILL_TO_WIN_PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {}

  const newStatus = getBillToWinLevelStatus(cleanPhone);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('ss_build_to_win_updated', {
        detail: { phone: cleanPhone, newTotalAmount: newStatus.activeBalance, claimedLevel: levelNumber }
      })
    );
  }

  return {
    success: true,
    claimed,
    newStatus
  };
}

export function addBuildToWinEntry(params: {
  customerPhone: string;
  customerName: string;
  purchaseDate?: string;
  billNumber?: string;
  billAmount: number;
  billDetails?: string;
  photoPreviewUrl?: string;
}): {
  success: boolean;
  entry?: BuildToWinEntry;
  originalBillAmount?: number;
  creditedAmount?: number;
  newTotalAmount: number;
  levelStatus?: BillToWinLevelStatus;
  error?: string;
} {
  const cleanPhone = params.customerPhone.replace(/[^0-9]/g, '');
  const rawAmount = Number(params.billAmount);
  const cleanBillNumber = (params.billNumber || '').trim().toUpperCase();

  if (!cleanPhone || cleanPhone.length < 10) {
    return { success: false, newTotalAmount: 0, error: 'சரியான போன் நம்பரை உள்ளிடவும் (Valid phone number is required).' };
  }

  if (!cleanBillNumber || cleanBillNumber.length < 3) {
    const status = getBillToWinLevelStatus(cleanPhone);
    return {
      success: false,
      newTotalAmount: status.activeBalance,
      levelStatus: status,
      error: 'தயவுசெய்து பில் எண்ணை உள்ளிடவும் (Please enter a valid Bill Number, minimum 3 characters).'
    };
  }

  // Enforce live Admin daily starting bill number for Bill to Win
  const activeMinBill = getActiveStartingBillNumber();
  const minBillCheck = validateMinimumBillNumber(cleanBillNumber, activeMinBill);
  if (!minBillCheck.isValid) {
    const status = getBillToWinLevelStatus(cleanPhone);
    return {
      success: false,
      newTotalAmount: status.activeBalance,
      levelStatus: status,
      error: minBillCheck.message || `பில் எண் ${activeMinBill} அல்லது அதற்கு மேல் இருக்க வேண்டும் (Bill number must be ${activeMinBill} or above).`
    };
  }

  // STRICT 1-BILL = 1-TIME RULE: If used in Scratch Card, Bill to Win, Bill to Points, or Cash Voucher, reject!
  const anywhereStatus = checkBillStatusAnywhere(cleanBillNumber);
  const alreadyRedeemed = isBillAlreadyRedeemed(cleanBillNumber);
  if (anywhereStatus.isUsed || alreadyRedeemed) {
    const status = getBillToWinLevelStatus(cleanPhone);
    const errMsg =
      anywhereStatus.message ||
      (alreadyRedeemed?.prize?.description ||
        `பில் எண் #${cleanBillNumber} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும் (One bill = 1 time use only).`);
    return {
      success: false,
      newTotalAmount: status.activeBalance,
      levelStatus: status,
      error: errMsg
    };
  }

  if (isNaN(rawAmount) || rawAmount <= 0) {
    const status = getBillToWinLevelStatus(cleanPhone);
    return {
      success: false,
      newTotalAmount: status.activeBalance,
      levelStatus: status,
      error: 'தயவுசெய்து சரியான பில் தொகையை உள்ளிடவும் (Please enter a valid bill amount).'
    };
  }

  // Only 50% of the total bill amount is added to Bill to Win
  const creditedAmount = Math.round(rawAmount * 0.5 * 100) / 100;
  const nowIso = new Date().toISOString();

  const entry: BuildToWinEntry = {
    id: `btw-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    customerPhone: cleanPhone,
    customerName: params.customerName.trim() || 'Valued Member',
    purchaseDate: params.purchaseDate || nowIso.slice(0, 10),
    billNumber: cleanBillNumber,
    originalBillAmount: rawAmount,
    billAmount: creditedAmount,
    billDetails: params.billDetails?.trim() || undefined,
    hasPhoto: Boolean(params.photoPreviewUrl),
    photoPreviewUrl: params.photoPreviewUrl,
    submittedAt: nowIso,
    sentToWhatsApp: true
  };

  try {
    const all = getBuildToWinEntries();
    all.unshift(entry);
    const trimmed = all.map((item, idx) =>
      idx >= 15 && item.photoPreviewUrl ? { ...item, photoPreviewUrl: undefined } : item
    );
    localStorage.setItem(BUILD_TO_WIN_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    try {
      const all = getBuildToWinEntries();
      all.unshift({ ...entry, photoPreviewUrl: undefined });
      localStorage.setItem(BUILD_TO_WIN_STORAGE_KEY, JSON.stringify(all));
    } catch {}
  }

  // Sync to Firestore bill_to_win_entries so Admin Daily Reports see all devices in real time
  syncBillToWinEntryToFirestore(entry).catch(() => {});

  // Lock this bill globally so it CANNOT be reused in Scratch Card or any other option
  saveServerGlobalUsedBill({
    billNumber: cleanBillNumber,
    source: 'bill_to_win',
    billAmount: rawAmount,
    redeemedAt: nowIso,
    customerPhone: cleanPhone,
    customerName: entry.customerName
  });

  if (typeof window !== 'undefined') {
    fetch('/api/bills/record-redeemed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        billNumber: cleanBillNumber,
        billAmount: rawAmount,
        redeemedAt: nowIso,
        claimed: true,
        customerPhone: cleanPhone,
        customerName: entry.customerName,
        source: 'bill_to_win',
        prize: {
          id: 'bill-to-win-used',
          name: 'Bill to Win (50% Credit)',
          category: 'Bill to Win'
        }
      })
    }).catch(() => {});
  }

  const levelStatus = getBillToWinLevelStatus(cleanPhone);
  const newTotalAmount = levelStatus.activeBalance;

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ss_build_to_win_updated', { detail: { phone: cleanPhone, newTotalAmount } }));
  }

  return {
    success: true,
    entry,
    originalBillAmount: rawAmount,
    creditedAmount,
    newTotalAmount,
    levelStatus
  };
}

/**
 * Transfers exact SS Coins from sender's Wallet into either their own Bill to Win progress
 * OR another person's Bill to Win progress (no 67800 bill restriction, no 50% deduction — full coin count sent).
 */
export function sendSSCoinsToBillToWin(params: {
  senderPhone: string;
  recipientPhone?: string;
  recipientName?: string;
  coins: number;
  note?: string;
  channel?: 'wallet_transfer' | 'qr_scan' | 'self_bill_to_win';
}): {
  success: boolean;
  updatedSender?: CustomerAccount;
  recipientAccount?: CustomerAccount;
  entry?: BuildToWinEntry;
  recipientLevelStatus?: BillToWinLevelStatus;
  transferRecord?: CoinTransferRecord;
  error?: string;
} {
  const cleanSender = (params.senderPhone || '').replace(/[^0-9]/g, '').slice(-10);
  const cleanRecipient = (params.recipientPhone || params.senderPhone || '').replace(/[^0-9]/g, '').slice(-10);
  const coins = Math.floor(Number(params.coins));
  const note = params.note?.trim();
  const isSelfTransfer = cleanSender === cleanRecipient;
  const channel = params.channel || (isSelfTransfer ? 'self_bill_to_win' : 'qr_scan');

  if (cleanSender.length !== 10) {
    return { success: false, error: 'Valid sender mobile number is required.' };
  }
  if (cleanRecipient.length !== 10) {
    return {
      success: false,
      error: 'சரியான 10 இலக்க மொபைல் எண் தேவை (Valid recipient mobile number required).'
    };
  }
  if (isNaN(coins) || coins <= 0) {
    return {
      success: false,
      error: 'குறைந்தபட்சம் 1 SS Coin உள்ளிடவும் (Please enter at least 1 SS Coin).'
    };
  }

  const accounts = getCustomerAccounts();
  let sender = accounts.find(
    (a) => a.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanSender
  );
  if (!sender) {
    const active = getCurrentCustomer();
    if (active && active.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanSender) {
      sender = { ...active };
    }
  }
  if (!sender) {
    return { success: false, error: 'Sender account not found.' };
  }

  const senderBalance = sender.points || 0;
  if (senderBalance < coins) {
    return {
      success: false,
      error: `போதுமான SS Coin இல்லை! உங்கள் இருப்பு: ${senderBalance.toLocaleString()} SS Coins (Insufficient balance).`
    };
  }

  // Deduct exact coins from sender's wallet
  const updatedSender: CustomerAccount = {
    ...sender,
    points: senderBalance - coins
  };
  saveCustomerAccount(updatedSender, true);

  const current = getCurrentCustomer();
  if (current && current.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanSender) {
    setCurrentCustomer(updatedSender);
  }

  // Ensure recipient account record exists locally
  let recipient = isSelfTransfer
    ? updatedSender
    : accounts.find((a) => a.whatsappNumber.replace(/[^0-9]/g, '').slice(-10) === cleanRecipient);
  if (!recipient) {
    recipient = {
      whatsappNumber: cleanRecipient,
      password: cleanRecipient.slice(-4),
      name: params.recipientName?.trim() || `Member ${cleanRecipient.slice(-4)}`,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      points: 0,
      status: 'active'
    };
    saveCustomerAccount(recipient, true);
  } else if (
    !isSelfTransfer &&
    params.recipientName?.trim() &&
    (!recipient.name || recipient.name.startsWith('Member '))
  ) {
    recipient = { ...recipient, name: params.recipientName.trim() };
    saveCustomerAccount(recipient, true);
  }

  const nowIso = new Date().toISOString();
  const senderNameClean = updatedSender.name?.trim() || `Member ${cleanSender.slice(-4)}`;
  const recipientNameClean =
    (recipient.name && !recipient.name.startsWith('Member ')
      ? recipient.name.trim()
      : params.recipientName?.trim()) ||
    recipient.name ||
    `Member ${cleanRecipient.slice(-4)}`;

  const senderDisplay = `${senderNameClean} (+91 ${cleanSender})`;
  const recipientDisplay = `${recipientNameClean} (+91 ${cleanRecipient})`;

  const qrBillTag = isSelfTransfer
    ? `WLT-BTW-${Date.now().toString().slice(-6)}`
    : `QR-BTW-${Date.now().toString().slice(-6)}`;
  const entry: BuildToWinEntry = {
    id: `btw-coin-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    customerPhone: cleanRecipient,
    customerName: recipientNameClean,
    purchaseDate: nowIso.slice(0, 10),
    billNumber: qrBillTag,
    originalBillAmount: coins,
    billAmount: coins,
    billDetails: (isSelfTransfer
      ? `Wallet → Bill to Win (+${coins.toLocaleString()} SS Coins)${note ? ` · ${note}` : ''}`
      : `Coin Transfer (+${coins.toLocaleString()} SS Coins) from ${senderDisplay}${note ? ` · ${note}` : ''}`
    ).slice(0, 240),
    hasPhoto: false,
    submittedAt: nowIso,
    sentToWhatsApp: false
  };

  try {
    const all = getBuildToWinEntries();
    all.unshift(entry);
    localStorage.setItem(BUILD_TO_WIN_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }

  const transferId = `TRN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const transferRecord: CoinTransferRecord = {
    id: transferId,
    fromPhone: cleanSender,
    fromName: senderNameClean,
    toPhone: cleanRecipient,
    toName: recipientNameClean,
    coins,
    destination: 'bill_to_win',
    channel,
    note: note || undefined,
    senderBalanceAfter: updatedSender.points || 0,
    receiverBalanceAfter: recipient.points || 0,
    createdAt: nowIso,
    status: 'completed'
  };
  saveCoinTransferRecord(transferRecord);

  const cashEq = (coins / 1000) * 100;
  addWalletTransaction({
    id: `txn-btw-out-${transferId}`,
    customerPhone: cleanSender,
    type: 'redeem',
    points: -coins,
    cashEquivalent: cashEq,
    description: isSelfTransfer
      ? `Transferred ${coins.toLocaleString()} SS Coins from Wallet to My Bill to Win${note ? ` · ${note}` : ''}`
      : `Sent ${coins.toLocaleString()} SS Coins to ${recipientDisplay} (Bill to Win)${note ? ` · ${note}` : ''}`,
    date: nowIso,
    transferId,
    counterpartyPhone: cleanRecipient,
    counterpartyName: recipientNameClean,
    direction: 'sent',
    destination: 'bill_to_win',
    channel,
    note
  });

  syncCoinTransferToFirestore({
    transfer: transferRecord,
    senderWallet: {
      phone: cleanSender,
      name: senderNameClean,
      points: updatedSender.points || 0,
      status: updatedSender.status
    },
    receiverWallet: {
      phone: cleanRecipient,
      name: recipientNameClean,
      points: recipient.points || 0,
      status: recipient.status
    },
    billToWinEntry: {
      id: entry.id,
      customerPhone: entry.customerPhone,
      customerName: entry.customerName,
      purchaseDate: entry.purchaseDate,
      billNumber: entry.billNumber,
      originalBillAmount: entry.originalBillAmount,
      billAmount: entry.billAmount,
      billDetails: entry.billDetails,
      hasPhoto: entry.hasPhoto,
      submittedAt: entry.submittedAt,
      sentToWhatsApp: entry.sentToWhatsApp
    }
  }).catch(() => {});

  const recipientLevelStatus = getBillToWinLevelStatus(cleanRecipient);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ss_wallet_updated'));
    window.dispatchEvent(
      new CustomEvent('ss_build_to_win_updated', {
        detail: { phone: cleanRecipient, newTotalAmount: recipientLevelStatus.activeBalance }
      })
    );
  }

  return {
    success: true,
    updatedSender,
    recipientAccount: recipient,
    entry,
    recipientLevelStatus,
    transferRecord
  };
}
