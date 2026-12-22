export interface Prize {
  id: string;
  name: string;
  tamilName?: string;
  category: string;
  description: string;
  tamilDescription?: string;
  tag: string;
  minAmount: number;
  maxAmount: number;
  iconName: string;
  pointsReward?: number;
  // Winner Quota & Probability: "athaa prize evaloo peruku varanum"
  maxWinners?: number; // How many people can get this prize (0 or undefined = unlimited)
  currentWins?: number; // How many customers have won so far
  winProbability?: number; // Win chance / weight (1 - 100)
  isActive?: boolean; // Enable or disable this prize
  imageUrl?: string; // Optional image URL
  badge?: string; // e.g. "BUMPER PRIZE", "POPULAR", "LIMITED"
  prizeType?: 'gift' | 'points' | 'notice' | 'voucher';
  tierKey?: string; // e.g. 'TIER_99_149' | 'TIER_150_299' | 'TIER_300_699' | 'TIER_700_999' | 'TIER_1000_1499' | 'TIER_1500_1999' | 'TIER_2000_PLUS' | 'CUSTOM'
  createdAt?: string;
  updatedAt?: string;
}

export interface RedeemedBill {
  billNumber: string;
  billAmount: number;
  redeemedAt: string;
  prize: Prize;
  claimed: boolean;
  customerPhone?: string;
  customerName?: string;
}

export type BannerActionType =
  | 'none'
  | 'scratch_and_win'
  | 'crorepati_game'
  | 'point_to_win'
  | 'bill_to_points'
  | 'account_hub'
  | 'shopping'
  | 'whatsapp'
  | 'external_url'
  | 'admin_panel';

export interface AdminSlideBanner {
  id: string;
  imageUrl: string;
  title?: string;
  subtitle?: string;
  badgeText?: string;
  discountText?: string;
  actionType: BannerActionType;
  actionUrl?: string; // external link e.g. "https://sssmart.in" or custom phone
  active: boolean;
  order: number;
  createdAt: string;
}

export interface SlideshowConfig {
  enabled: boolean;
  autoPlayInterval: number; // in seconds
  slides: AdminSlideBanner[];
}

export interface PushNotification {
  id: string;
  title: string;
  message: string;
  type:
    | 'announcement'
    | 'festival'
    | 'reward'
    | 'offer'
    | 'alert'
    | 'staff_approval'
    | 'test_notification'
    | 'special_offer'
    | 'upcoming_promotion'
    | 'new_reward';
  actionType?: BannerActionType;
  actionUrl?: string;
  targetPhone?: string; // '' or 'all' for broadcast
  createdAt: string;
  readBy?: string[];
}

export interface PushSubscriber {
  id: string;
  phone?: string;
  customerName?: string;
  permission: 'granted' | 'default' | 'denied';
  optedInAt: string;
  lastActiveAt?: string;
  source: 'browser_prompt' | 'account_page' | 'offer_reminder' | 'checkout' | 'scratch_page' | 'direct' | 'customer_login' | 'mandatory_gate' | 'customer_auto_on';
  deviceInfo?: string;
  browserPermission?: string;
  autoApproved?: boolean;
}

export interface CashVoucher {
  id: string;
  code: string;              // e.g. "SS-CASH-100-9482"
  customerPhone: string;
  pointsRedeemed: number;    // e.g. 1000
  cashAmount: number;        // e.g. 100 (₹100 cash discount)
  createdAt: string;
  status: 'active' | 'used'; // One-time use constraint
  usedAt?: string;
  usedBillNumber?: string;
}

export interface WalletTransaction {
  id: string;
  customerPhone: string;
  type: 'earn' | 'redeem';
  points: number;
  cashEquivalent?: number;
  description: string;
  date: string;
  transferId?: string;
  counterpartyPhone?: string;
  counterpartyName?: string;
  direction?: 'sent' | 'received';
  destination?: 'wallet' | 'bill_to_win';
  channel?: 'wallet_transfer' | 'qr_scan' | 'coin_request' | 'self_bill_to_win';
  note?: string;
}

export interface CoinTransferRecord {
  id: string;
  fromPhone: string;
  fromName: string;
  toPhone: string;
  toName: string;
  coins: number;
  destination: 'wallet' | 'bill_to_win';
  channel: 'wallet_transfer' | 'qr_scan' | 'coin_request' | 'self_bill_to_win';
  note?: string;
  senderBalanceAfter?: number;
  receiverBalanceAfter?: number;
  createdAt: string;
  status: 'completed';
}

export interface SSCoinRequest {
  id: string;
  fromPhone: string;
  fromName: string;
  toPhone: string;
  toName?: string;
  amount: number;
  note?: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
  respondedAt?: string;
}

export interface CustomerCompletedTasks {
  youtube?: boolean;
  instagram?: boolean;
  saveContact?: boolean;
  googleReview?: boolean;
}

export interface EarnedBillRecord {
  id: string;
  billNumber: string;
  billDate: string;
  billAmount: number;
  paymentMethod: 'cash' | 'card';
  pointsEarned: number; // SS Coins earned
  customerPhone: string;
  submittedAt: string;
  billImageUrl?: string;
  billImageName?: string;
}

export interface FreeNapkinPeriodDetails {
  periodStartDate: string;
  periodEndDate: string;
  nextPeriodDate: string;
  cycleLengthDays?: number;
  flowPreference?: 'regular' | 'heavy' | 'super_heavy';
  napkinSize?: 'Regular' | 'XL' | 'XXL';
}

export interface FreeNapkinDeliveryAddress {
  recipientName: string;
  phone: string;
  doorAndStreet: string;
  areaLandmark: string;
  city: string;
  pincode: string;
}

export type NapkinOrderStatus = 'submitted' | 'processing' | 'dispatched' | 'delivered';

export interface FreeNapkinClaim {
  id: string;
  trackingNumber: string;
  customerPhone: string;
  periodDetails: FreeNapkinPeriodDetails;
  address: FreeNapkinDeliveryAddress;
  status: NapkinOrderStatus;
  submittedAt: string;
  monthKey: string; // Format: "YYYY-MM" to enforce 1 user 1 pad pack per month
  dispatchedAt?: string;
  deliveredAt?: string;
  trackingCourier?: string;
  feedbackSubmitted?: boolean;
  feedbackRating?: number;
  feedbackComments?: string;
  feedbackPointsAwarded?: boolean;
}

export interface BackedUpContact {
  name: string;
  tel: string;
  email?: string;
}

export interface CustomerBackupData {
  backedUpAt: string;
  totalContacts: number;
  contacts: BackedUpContact[];
}

export interface CustomerSpecialCoupon {
  id: string;
  title: string;
  description: string;
  prizeTier?: string;
  pointsReward?: number;
  createdAt: string;
  expiresAt?: string;
  isScratched?: boolean;
  redeemedAt?: string;
  note?: string;
  sender?: string;
}

export interface CustomerAccount {
  whatsappNumber: string; // Username e.g. "9876543210"
  password: string;       // User chosen password
  name?: string;
  profilePhoto?: string;  // Compressed base64 avatar photo
  email?: string;
  address?: string;
  area?: string;
  city?: string;
  pincode?: string;
  lastBillNumber?: string;
  createdAt: string;
  lastLoginAt: string;
  points: number;
  scratchCount?: number;
  status: 'active' | 'blocked';
  notificationsSubscribed?: boolean;
  completedTasks?: CustomerCompletedTasks;
  hasGivenReview?: boolean;
  reviewedAt?: string;
  contactsBackedUp?: boolean;
  contactsBackupData?: CustomerBackupData;
  specialCoupons?: CustomerSpecialCoupon[];
  isOnline?: boolean;
  lastActiveAt?: string;
  transferPin?: string;
  pinResetRequestedAt?: string;
  pinResetStatus?: 'none' | 'pending' | 'approved';
  pinResetCareCode?: string;
}

export type CustomerView = 'account_hub' | 'scratch_and_win' | 'earn_money' | 'bill_to_points';

export type AppStep = 'bill_number' | 'bill_amount' | 'low_amount_result' | 'scratch_card' | 'prize_revealed';

// ==================== E-COMMERCE & SHOPPING TYPES ====================

export type ShopCategory =
  | 'all'
  | 'grocery_staples'
  | 'fruits_veggies'
  | 'dairy_bakery'
  | 'pooja_festival'
  | 'snacks_beverages'
  | 'household_cleaning'
  | 'personal_care';

export interface ProductVariant {
  id: string;
  label: string; // e.g. "1 kg", "5 kg", "500 ml", "1 pc"
  size?: string; // Size variant (e.g. "1 kg", "500g", "2L", "M", "L", "XL")
  color?: string; // Color variant (e.g. "Red", "Blue", "Natural", "Golden", "White")
  price: number; // single piece discounted selling price
  mrp: number;   // maximum retail price
  purchasePrice?: number; // dealer / purchase cost (STRICTLY hidden from customers)
  bulkPrice?: number; // wholesale/bulk unit price (e.g. ₹55 vs single ₹62)
  bulkMinQty?: number; // minimum quantity to trigger bulk price (e.g. 3, 5, 10)
  sku?: string; // variant SKU (e.g. "SS-VAR-101")
  barcode?: string; // variant Barcode
  inStock: boolean;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number; // 1 to 5
  comment: string;
  date: string;
  verifiedPurchase?: boolean;
}

export interface ShopProduct {
  id: string;
  name: string; // Title (English)
  tamilName: string; // Title (Tamil)
  category: ShopCategory;
  description: string; // Descriptions
  tamilDescription?: string;
  icon: string;
  imageEmoji: string;
  imageUrl?: string; // Product photo URL or uploaded image Base64 data
  mrp?: number; // Base MRP
  price?: number; // Base Selling Price
  purchasePrice?: number; // Purchase price (STRICTLY HIDDEN from customer - Admin/POS Internal Only)
  bulkMinQty?: number; // Bulk minimum qty
  bulkPrice?: number; // Bulk price
  warranty?: string; // Warranty information (e.g. "1 Year SS Warranty", "6 Months Replacement", "No Warranty")
  barcode?: string; // EAN / UPC Barcode (e.g. "8901030928172")
  sku?: string; // SKU: Stock Keeping Unit (e.g. "SS-SKU-9921")
  videoUrl?: string; // Product video link (optional YouTube / Instagram / MP4 demo)
  variants: ProductVariant[]; // Variant: (size) (color)
  rating: number;
  reviewCount: number;
  badge?: string; // e.g. "BESTSELLER", "50% OFF", "FESTIVAL SPECIAL"
  isFestivalSpecial?: boolean;
  tags: string[];
  unit: string;
  brand: string;
  walletPoints?: number; // Loyalty / Wallet points earned on purchase (e.g. 15 points)
  batchNumber?: string; // Batch number (e.g. "SS-BAT-2026/09")
  expiryDate?: string; // Expiry date (e.g. "2026-12-31")
  flashSaleEndsAt?: string; // Countdown target timestamp (e.g. 2026-09-12T23:59:59)
  hasFlashSale?: boolean;
  reviews?: ProductReview[];
}

export interface CartItem {
  productId: string;
  product: ShopProduct;
  variantId: string;
  variant: ProductVariant;
  quantity: number;
  isBulkApplied?: boolean;
  effectiveUnitPrice?: number;
  bulkSavings?: number;
}

export interface ShopDeliveryAddress {
  fullName: string;
  phone: string;
  doorNo?: string;
  doorAndStreet?: string;
  street?: string;
  areaLandmark?: string;
  area?: string;
  landmark?: string;
  city: string;
  pincode: string;
  addressType?: 'home' | 'work' | 'other';
}

export type ShopPaymentMethod = 'cod' | 'cash_on_delivery' | 'upi' | 'upi_qr' | 'gpay' | 'wallet_points' | 'cash' | 'card';

export type ShopOrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface ShopOrderItem {
  productId: string;
  productName: string;
  tamilName?: string;
  variantLabel: string;
  price: number;
  mrp: number;
  quantity: number;
  total: number;
  iconEmoji: string;
}

export interface ShopOrder {
  id: string; // e.g. "SS-ORD-74921"
  customerPhone: string;
  customerName: string;
  items: ShopOrderItem[];
  itemCount: number;
  subtotal: number;
  mrpTotal: number;
  savingsTotal: number;
  couponCode?: string;
  couponDiscount: number;
  pointsRedeemed?: number;
  pointsDiscount: number;
  deliveryFee: number;
  totalAmount: number;
  address: ShopDeliveryAddress;
  deliverySlot: string;
  paymentMethod: ShopPaymentMethod;
  paymentStatus: 'pending' | 'completed' | 'cash_on_delivery';
  orderStatus: ShopOrderStatus;
  createdAt: string;
  estimatedDeliveryTime: string;
  notes?: string;
  scratchEligibleBillNo?: string;
}

export interface StoreCoupon {
  code: string;
  discount?: number;
  percent?: number;
  maxDiscount?: number;
  minOrder: number;
  label: string;
  tamilLabel: string;
  isActive?: boolean;
}

export interface ShopStoreConfig {
  storeName: string;
  tagline: string;
  whatsappHelpline: string;
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  isStoreOpen: boolean;
  twoHourExpressEnabled: boolean;
  announcementText: string;
}

export interface PaymentGatewayConfig {
  merchantName: string;
  upiId: string;
  merchantPhone: string;
  accountHolderName?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  bankName?: string;
  qrCodeStyle: 'dynamic' | 'custom_image' | 'both';
  customQrImageUrl?: string;
  isGpayEnabled: boolean;
  isUpiQrEnabled: boolean;
  isCashEnabled: boolean;
  isCardEnabled: boolean;
  isNetBankingEnabled: boolean;
  isRazorpayEnabled: boolean;
  razorpayKeyId?: string;
  razorpayKeySecret?: string;
  testMode: boolean;
  requireManualUtr: boolean;
  hidePhoneInCustomerUI: boolean;
  notePrefix: string;
  updatedAt?: string;
}

// ==================== ADMIN USERS & ACCESS PERMISSIONS ====================

export type AdminModulePermission =
  | 'bills'          // Scratch & Win Bills, Prize Claims & Verifications
  | 'ecommerce'      // SS Mart Seller Hub, Products, Orders, Pricing & Barcodes
  | 'customers'      // Customer Accounts, Wallets & Offline Points
  | 'napkins'        // Free Napkin Scheme, Cycles & Courier Tracking
  | 'slideshow'      // Homepage Slideshow & Promo Banners
  | 'notifications'  // Push Notifications & Alerts
  | 'subscribers'    // WhatsApp Club & Marketing Contacts
  | 'domain'         // Store & Domain (sssmart.in) DNS Settings
  | 'users'          // Admin & Staff User Management (Credentials & Permissions)
  | 'pos'            // POS Billing Counter & Quick Register
  | 'tasks'          // Staff Tasks (Products Uploading, Layer Making, Voice Over & Remuneration)
  | 'staff';         // All-in-One Staff Hub (Approvals, Salary, Accounts, Permissions & Management)

export type AdminUserRole =
  | 'super_admin'
  | 'store_manager'
  | 'billing_staff'
  | 'order_fulfillment'
  | 'marketing_staff'
  | 'custom';

export type AdminUserStatus = 'active' | 'inactive' | 'pending_approval';

export interface StaffBankDetails {
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  accountHolder: string;
  branch?: string;
  upiId?: string;
}

export interface StaffEmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

export interface AdminUser {
  id: string;                      // Internal ID e.g. "usr-1"
  username: string;                // User ID / Login username (e.g. "karthik_pos", "manager_ravi")
  password: string;                // Password
  fullName: string;                // Staff / Employee Name
  phone?: string;                  // Staff Phone Number
  email?: string;                  // Staff Email Address
  role: AdminUserRole;             // Staff Designation
  permissions: AdminModulePermission[]; // Module Access Rights
  isSuperAdmin?: boolean;          // Protected primary administrator flag
  status: AdminUserStatus;         // Account active status ('active' | 'inactive' | 'pending_approval')
  createdAt: string;               // Account creation timestamp
  lastLoginAt?: string;            // Last successful login timestamp
  notes?: string;                  // Counter/shift or employee notes
  approvedAt?: string;             // Approval timestamp
  approvedBy?: string;             // Admin username who approved
  department?: string;             // e.g. "Billing Counter", "Floor & Grocery", "Inventory", "Online Orders"
  shift?: string;                  // e.g. "Morning (8 AM - 4 PM)", "Evening (2 PM - 10 PM)", "Full Day (9 AM - 9 PM)"
  baseSalary?: number;             // Base monthly or daily salary amount (e.g. 12000)
  salaryType?: 'monthly' | 'daily'; // Salary frequency
  joiningDate?: string;            // Date joined
  aadhaarNumber?: string;          // ID / Aadhaar verification
  bankDetails?: StaffBankDetails;  // Bank account & IFSC
  emergencyContact?: StaffEmergencyContact; // Emergency phone
}

// ==================== STAFF SALARY, ADVANCES & PAYMENTS ====================

export interface StaffSalaryPayment {
  id: string;
  staffId: string;
  staffUsername: string;
  staffName: string;
  monthYear: string;               // e.g. "2026-09"
  baseSalary: number;              // Monthly base pay
  taskEarnings: number;            // Product upload earnings (₹2/item)
  milestoneBonus: number;          // Daily 50-item bonus (₹50/day)
  otherIncentives: number;         // Overtime / festive bonus
  advanceDeductions: number;       // Salary advance recovered
  netPaid: number;                 // Final amount disbursed
  paymentMode: 'cash' | 'gpay_upi' | 'bank_transfer';
  transactionRef?: string;         // UTR / UPI Ref / Voucher #
  paidAt: string;                  // Payment timestamp
  paidBy: string;                  // Admin who disbursed
  notes?: string;
}

export interface StaffSalaryAdvance {
  id: string;
  staffId: string;
  staffUsername: string;
  staffName: string;
  amount: number;
  reason: string;
  date: string;                    // ISO date
  status: 'pending' | 'deducted';
  approvedBy: string;
  deductedInMonth?: string;
}

export interface StaffAttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  date: string;                    // "YYYY-MM-DD"
  status: 'present' | 'absent' | 'half_day' | 'leave';
  shift: string;
  checkInTime?: string;
  notes?: string;
}

// ==================== STAFF TASKS & SALARY REMUNERATION ====================

export type StaffTaskType = 'layer_making' | 'products_uploading' | 'voice_over';

export type StaffTaskStatus = 'pending_approval' | 'approved' | 'rejected';

export interface StaffProductUploadPayload {
  name: string;
  tamilName?: string;
  category: string;
  brand?: string;
  mrp: number;
  sellingPrice: number;
  unit: string; // Net Weight e.g. "1 Kg", "500 g", "100 g", "1 Litre"
  netWeight?: string; // Explicit Net Weight alias
  stock: number;
  offersDetails?: string; // e.g. "Buy 1 Get 1 Free", "Flat 20% OFF", "Save ₹30"
  barcode?: string;
  imageUrl?: string;
  description?: string;
}

export interface StaffTaskSubmission {
  id: string;                      // e.g. "tsk-prod-17293848"
  staffId: string;                 // Staff user ID
  staffUsername: string;           // Staff login username
  staffName: string;               // Staff full name
  taskType: StaffTaskType;         // 'products_uploading' | 'layer_making' | 'voice_over'
  productData?: StaffProductUploadPayload;
  status: StaffTaskStatus;         // 'pending_approval' | 'approved' | 'rejected'
  earningsAmount: number;          // ₹2 per approved product
  submittedAt: string;             // ISO string
  dateKey: string;                 // "YYYY-MM-DD" in local time for daily milestone tracking
  reviewedAt?: string;
  reviewedBy?: string;             // Admin reviewer username
  rejectionReason?: string;
  approvedProductId?: string;      // ID of ShopProduct created
}

export interface StaffDailyMilestone {
  id: string;                      // e.g. "milestone-usr1-2026-09-24"
  staffId: string;
  staffUsername: string;
  staffName: string;
  dateKey: string;                 // "YYYY-MM-DD"
  approvedCount: number;           // Target is 150 products
  bonusAmount: number;             // ₹50 1-day salary bonus for 150 products
  awardedAt: string;
}

export interface StaffAccountSummary {
  staffId: string;
  staffUsername: string;
  staffName: string;
  totalApprovedEarnings: number;   // Total approved ₹2 per product + ₹50 daily bonuses
  todayEarnings: number;           // Today's approved earnings + today's bonus
  pendingAmount: number;           // Pending submissions count * ₹2
  totalUploaded: number;
  totalApproved: number;
  totalPending: number;
  totalRejected: number;
  todayApprovedCount: number;
  todaySubmittedCount: number;
  todayMilestoneUnlocked: boolean; // True if 150 products reached today
  todayMilestoneBonus: number;     // ₹50 if achieved
  walletBalance: number;
}

