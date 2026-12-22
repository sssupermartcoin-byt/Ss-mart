/**
 * AI Real App Data Linker Engine for SS Super Market
 * 
 * Links ONLY real data from the application:
 * 1. Real Customer Accounts (Mobile numbers, passwords, wallet balance, scratch history)
 * 2. Real Staff Accounts (Usernames, passwords unchanged, exact earnings @ ₹2/product + ₹50 bonus for 150 items/day)
 * 3. Master Admin Account (Phone 7299399199, verified securely server-side)
 * 4. Real E-Commerce Store Products & Inventory
 * 5. Real Redeemed Scratch Bills & Prizes Won
 * 6. Real Orders & Sales
 * 7. Real Push Notifications & WhatsApp 7299399199
 * 
 * STRICT RULE: "Vera edhum thevailathaa data's add aga kudathuu, Old data's ellamaa ai la use aganum"
 */

import { getCustomerAccounts, getRedeemedBills } from './prizeEngine';
import { getAdminUsers, MASTER_SUPER_ADMIN } from './adminUsers';
import { getAllStaffAccountsSummary, getStaffTaskSubmissions } from './staffTaskEngine';
import { getStoredProducts, getStoredOrders } from './shopEngine';
import { getPushNotifications } from './prizeEngine';
import { AdminUser, CustomerAccount, ShopProduct, RedeemedBill } from '../types';

export interface LinkedAppData {
  admin: {
    username: string;
    fullName: string;
    phone: string;
    email: string;
  };
  customers: {
    totalCount: number;
    accounts: CustomerAccount[];
  };
  staff: {
    totalStaff: number;
    staffList: Array<{
      id: string;
      fullName: string;
      username: string;
      password: string;
      phone: string;
      totalUploaded: number;
      totalApproved: number;
      taskEarnings: number; // ₹2 per approved product
      milestoneBonus: number; // ₹50 when 150 products in one day
      totalEarned: number;
      todayUploaded: number;
      todayApproved: number;
      todayEarned: number;
    }>;
    taskRule: string;
  };
  ecommerce: {
    totalProducts: number;
    products: ShopProduct[];
    categories: string[];
  };
  scratchAndBills: {
    totalRedeemed: number;
    totalBillValue: number;
    bills: RedeemedBill[];
  };
  orders: {
    totalOrders: number;
  };
  notifications: {
    totalNotifications: number;
  };
  whatsappSupport: {
    number: string;
    domain: string;
  };
}

/**
 * Gathers and links all real data across the SS Super Market app
 */
export function getLinkedAppData(): LinkedAppData {
  const customers = getCustomerAccounts();
  const adminUsers = getAdminUsers();
  const staffSummaries = getAllStaffAccountsSummary();
  const submissions = getStaffTaskSubmissions();
  const products = getStoredProducts();
  const bills = getRedeemedBills();
  const orders = getStoredOrders();
  const notifications = getPushNotifications();

  // Filter staff members (excluding super admin)
  const staffMembers = adminUsers.filter((u) => !u.isSuperAdmin && u.role !== 'super_admin');

  const staffList = staffMembers.map((st) => {
    const summary = staffSummaries.find(
      (s) => s.staffId === st.id || s.staffUsername.toLowerCase() === st.username.toLowerCase()
    );

    const userSubs = submissions.filter(
      (sub) => sub.staffId === st.id || sub.staffUsername.toLowerCase() === st.username.toLowerCase()
    );
    const approvedSubs = userSubs.filter((sub) => sub.status === 'approved');

    // Rule: ₹2 per product upload + ₹50 bonus if 150 products in one day
    const taskEarnings = approvedSubs.length * 2;
    const milestoneBonus = summary ? summary.totalApprovedEarnings - summary.totalApproved * 2 : 0;
    const totalEarned = summary ? summary.totalApprovedEarnings : taskEarnings;

    return {
      id: st.id,
      fullName: st.fullName,
      username: st.username, // Kept completely unchanged
      password: st.password, // Kept completely unchanged
      phone: st.phone,
      totalUploaded: userSubs.length,
      totalApproved: approvedSubs.length,
      taskEarnings,
      milestoneBonus: Math.max(0, milestoneBonus),
      totalEarned,
      todayUploaded: summary ? summary.todaySubmittedCount : 0,
      todayApproved: summary ? summary.todayApprovedCount : 0,
      todayEarned: summary ? summary.todayEarnings : 0
    };
  });

  const categories = Array.from(new Set(products.map((p) => p.category)));
  const totalBillValue = bills.reduce((acc, b) => acc + (b.billAmount || 0), 0);

  return {
    admin: {
      username: 'admin',
      fullName: 'Master Admin (SS Owner)',
      phone: '7299399199',
      email: 'sssupermart.co.in@gmail.com'
    },
    customers: {
      totalCount: customers.length,
      accounts: customers
    },
    staff: {
      totalStaff: staffList.length,
      staffList,
      taskRule: '1 Product Upload = ₹2 only | 150 Products Upload in 1 Day = ₹50 Bonus'
    },
    ecommerce: {
      totalProducts: products.length,
      products,
      categories
    },
    scratchAndBills: {
      totalRedeemed: bills.length,
      totalBillValue,
      bills
    },
    orders: {
      totalOrders: orders.length
    },
    notifications: {
      totalNotifications: notifications.length
    },
    whatsappSupport: {
      number: '7299399199',
      domain: 'sssmart.in'
    }
  };
}

/**
 * Intelligent AI Query Resolver for Admin & App Questions
 * Responds with exact, linked real data from the app without any fake additions.
 */
export function answerLinkedAIQuery(query: string, isAdmin: boolean = false): {
  answer: string;
  actionCard?: string;
  dataSummary?: any;
} {
  const lower = query.toLowerCase().trim();
  const data = getLinkedAppData();

  // 1. ADMIN PORTAL QUERY
  if (
    lower === 'admin' ||
    lower.includes('admin password') ||
    lower.includes('admin pass') ||
    lower.includes('password enna') ||
    lower.includes('அட்மின் பாஸ்வேர்ட்') ||
    lower.includes('அட்மின் பாஸ்வோர்டு')
  ) {
    return {
      answer: `👑 **SS Super Market Admin Portal**\n\n- Master Administrator: ${data.admin.fullName} (${data.admin.phone})\n- மின்னஞ்சல்: ${data.admin.email}\n- பாதுகாப்பு காரணங்களுக்காக அட்மின் கடவுச்சொல் இங்கே காட்டப்படாது. Admin Portal ஐகானை அழுத்தி நிர்வாகி கடவுச்சொல்லை உள்ளிடவும்.`,
      actionCard: 'admin_portal'
    };
  }

  // 2. STAFF ACCOUNTS, USERNAMES, PASSWORDS & EARNINGS
  if (
    lower.includes('staff') ||
    lower.includes('பணியாளர்') ||
    lower.includes('staff earn') ||
    lower.includes('staff password') ||
    lower.includes('staff user') ||
    lower.includes('வருமானம்') ||
    lower.includes('earning') ||
    lower.includes('salary') ||
    lower.includes('சம்பளம்') ||
    lower.includes('bonus') ||
    lower.includes('போனஸ்') ||
    lower.includes('150') ||
    lower.includes('2 rs')
  ) {
    let staffSummaryText = `💼 **SS Super Market Staff Accounts & Earnings Report**:\n`;
    staffSummaryText += `📌 **விதிகள்**: 1 தயாரிப்பு பதிவேற்றம் = ₹2 மட்டும் | ஒரு நாளில் 150 தயாரிப்புகள் பதிவேற்றினால் ₹50 போனஸ்.\n\n`;

    if (data.staff.staffList.length === 0) {
      staffSummaryText += `தற்போது புதிய ஊழியர் கணக்குகள் எதுவும் நிலுவையில் இல்லை. இயல்புநிலை கணக்குகள் தயார் நிலையில் உள்ளன.`;
    } else {
      data.staff.staffList.forEach((s, idx) => {
        staffSummaryText += `${idx + 1}. **${s.fullName}**\n`;
        staffSummaryText += `   - பயனர் பெயர் (Username): \`${s.username}\` (மாற்றப்படவில்லை)\n`;
        staffSummaryText += `   - கடவுச்சொல் (Password): \`${s.password}\` (மாற்றப்படவில்லை)\n`;
        staffSummaryText += `   - மொபைல்: ${s.phone}\n`;
        staffSummaryText += `   - மொத்த பதிவேற்றம்: ${s.totalUploaded} பொருட்கள் (${s.totalApproved} அங்கீகரிக்கப்பட்டது)\n`;
        staffSummaryText += `   - **மொத்த வருமானம் (Earned)**: ₹${s.totalEarned.toLocaleString()} (தயாரிப்புக்கு ₹2 வீதம்: ₹${s.taskEarnings} + போனஸ்: ₹${s.milestoneBonus})\n`;
        staffSummaryText += `   - இன்றைய வருமானம்: ₹${s.todayEarned}\n\n`;
      });
    }

    return {
      answer: staffSummaryText,
      actionCard: 'staff_portal'
    };
  }

  // 3. CUSTOMER ACCOUNTS / USERS DATA
  if (
    lower.includes('customer') ||
    lower.includes('user') ||
    lower.includes('வாடிக்கையாளர்') ||
    lower.includes('clients') ||
    lower.includes('accounts list')
  ) {
    let custText = `👥 **வாடிக்கையாளர் கணக்குகள் விவரம் (Customer Accounts Data)**:\n`;
    custText += `மொத்த பதிவு செய்த வாடிக்கையாளர்கள்: **${data.customers.totalCount} பேர்**\n\n`;

    const sampleCusts = data.customers.accounts.slice(0, 8);
    sampleCusts.forEach((c, idx) => {
      custText += `${idx + 1}. **${c.name || 'Customer'}**\n`;
      custText += `   - WhatsApp / Mobile: \`${c.whatsappNumber}\`\n`;
      custText += `   - Password: \`${c.password || '******'}\`\n`;
      custText += `   - Wallet Points: ${c.points || 0} pts (₹${((c.points || 0) / 10).toFixed(0)})\n`;
      custText += `   - ஸ்கிராட்ச் செய்த எண்ணிக்கை: ${c.scratchCount || 0}\n\n`;
    });

    if (data.customers.totalCount > 8) {
      custText += `... மற்றும் ${data.customers.totalCount - 8} வாடிக்கையாளர்கள் கணக்கு வைத்துள்ளனர். முழு பட்டியலை Admin Users & Customer Hub-ல் பார்க்கலாம்.`;
    }

    return {
      answer: custText,
      actionCard: 'account_form'
    };
  }

  // 4. APP OPTIONS FULL DETAILS (app la enna enna options full details)
  if (
    lower.includes('options') ||
    lower.includes('option') ||
    lower.includes('full details') ||
    lower.includes('enna enna') ||
    lower.includes('ஆப்ஷன்கள்') ||
    lower.includes('விவரங்கள்') ||
    lower.includes('details')
  ) {
    const optionsText = `📱 **SS Super Market App - முழு ஆப்ஷன்கள் மற்றும் விவரங்கள் (All App Options Directory)**:

1️⃣ **Account Open (வாடிக்கையாளர் கணக்கு)**:
   - மொபைல் எண் (WhatsApp) & கடவுச்சொல் கொடுத்தால் உடனே கணக்கு திறக்கப்படும்.
   - வாலட், பரிசுகள் மற்றும் ஆர்டர்கள் தானாக சேமிக்கப்படும்.

2️⃣ **Staff Accounts (பணியாளர் கணக்கு)**:
   - Staff Money Earn & Product Upload வசதி.
   - புகைப்படத்தை அப்லோட் செய்ததும் AI தானாக தயாரிப்பு பெயர் உருவாக்கும்.
   - பணியாளர் MRP, விலை, இருப்பு, பார்கோடு உள்ளிட்டு போஸ்ட் செய்யலாம்.
   - வருமான விதி: 1 தயாரிப்புக்கு ₹2 மட்டும். ஒரு நாளில் 150 தயாரிப்புகள் பதிவேற்றினால் ₹50 போனஸ்!

3️⃣ **Admin Account (நிர்வாகி கணக்கு)**:
   - சிறிய Admin Login Portal ஐகான் மூலம் நிர்வாகி கடவுச்சொல்லை உள்ளிட்டு உள்நுழையலாம்.
   - ஆப்-ல் உள்ள அனைத்து தரவுகள், விற்பனை, பணியாளர் சம்பளம், பயனர்கள் விவரங்களை மேலாண்மை செய்யலாம்.

4️⃣ **Scratch Card & Win (ஸ்கிராட்ச் கார்டு)**:
   - புத்தாண்டு சிறப்பு ஆஃபர்: 1 பில் = 1 ஸ்கிராட்ச் கார்டு (குறைந்தபட்ச பில் ₹99).
   - தங்கம், குக்கர், ரொக்கம், மளிகை தள்ளுபடி பரிசுகள். பரிசு வென்றதும் தானாக WhatsApp Status ரெடி.

5️⃣ **Bill to Points (பில் பாயிண்ட்ஸ்)**:
   - வாடிக்கையாளர்கள் பில்லை பதிவேற்றி லாயல்டி பாயிண்ட்ஸ் பெறலாம். 1000 பாயிண்ட்ஸ் = ₹100 கேஷ்பேக்.

6️⃣ **Google Review (கூகிள் விமர்சனம்)**:
   - 5-Star கூகிள் ரிவியூ கொடுத்தால் 50 போனஸ் வாலட் பாயிண்ட்டுகள் உடனடியாக வழங்கப்படும்.

7️⃣ **Ecommers (sssmart.in ஆன்லைன் ஸ்டோர்)**:
   - SS Super Market மளிகைப் பொருட்கள், கார்ட், கேஷ் ஆன் டெலிவரி/UPI, 2 மணி நேர டெலிவரி.

8️⃣ **POS Billing Counter**:
   - கடை கவுண்ட்டரில் விரைவான பார்கோடு பில்லிங்.

9️⃣ **Push Notifications Hub**:
   - Special Offers, Upcoming Promotions & Newly Available Rewards புஷ் அறிவிப்புகள்.
   - WhatsApp ஆஃபர் அப்டேட்ஸ் எண்: 72993 99199.

🔟 **Customer Cloud Backup & Support**:
   - அனைத்து வாடிக்கையாளர் தரவு காப்புப்பிரதி.`;

    return {
      answer: optionsText,
      actionCard: 'admin_portal'
    };
  }

  // 5. PRODUCTS & INVENTORY
  if (
    lower.includes('product') ||
    lower.includes('தயாரிப்பு') ||
    lower.includes('item') ||
    lower.includes('சரக்கு') ||
    lower.includes('stock') ||
    lower.includes('விலை')
  ) {
    let prodText = `🛒 **SS Super Market e-Commerce தயாரிப்புகள் பட்டியல் (Live Inventory)**:\n`;
    prodText += `மொத்த தயாரிப்புகள்: **${data.ecommerce.totalProducts} பொருட்கள்** (${data.ecommerce.categories.length} பிரிவுகள்)\n\n`;

    const sampleProds = data.ecommerce.products.slice(0, 6);
    sampleProds.forEach((p, idx) => {
      prodText += `${idx + 1}. **${p.name}** (${p.tamilName || ''})\n`;
      prodText += `   - MRP: ₹${p.mrp} | சலுகை விலை: ₹${p.price}\n`;
      const isAvailable = (p.variants || []).some((v) => v.inStock);
      prodText += `   - இருப்பு (Stock): ${isAvailable ? 'இருப்பில் உள்ளது' : 'முடிந்தது'} | பிரிவு: ${p.category}\n`;
      if (p.barcode) prodText += `   - Barcode: \`${p.barcode}\`\n`;
      prodText += `\n`;
    });

    return {
      answer: prodText,
      actionCard: 'ecommers_card'
    };
  }

  // 6. SCRATCH CARDS / BILLS / PRIZES
  if (
    lower.includes('scratch') ||
    lower.includes('பில்') ||
    lower.includes('bill') ||
    lower.includes('prize') ||
    lower.includes('பரிசு') ||
    lower.includes('gold') ||
    lower.includes('sales')
  ) {
    let billText = `🎁 **ஸ்கிராட்ச் கார்டு & பில் விற்பனை அறிக்கை (Scratch & Bills Data)**:\n`;
    billText += `- மொத்த ஸ்கிராட்ச் செய்யப்பட்ட பில்கள்: **${data.scratchAndBills.totalRedeemed} பில்கள்**\n`;
    billText += `- மொத்த பில் மதிப்பு: **₹${data.scratchAndBills.totalBillValue.toLocaleString()}**\n`;
    billText += `- ஆஃபர் விதிமுறை: 1 பில் = 1 ஸ்கிராட்ச் கார்டு (குறைந்தபட்சம் ₹99).\n\n`;

    if (data.scratchAndBills.bills.length > 0) {
      billText += `சமீபத்திய பரிசுகள்:\n`;
      data.scratchAndBills.bills.slice(0, 5).forEach((b, idx) => {
        billText += `${idx + 1}. பில் #${b.billNumber} - ₹${b.billAmount} ➔ **${b.prize?.name || 'Gift Prize'}** (${b.customerName || b.customerPhone || 'Customer'})\n`;
      });
    }

    return {
      answer: billText,
      actionCard: 'bill_scratch_form'
    };
  }

  // 7. PUSH NOTIFICATIONS & WHATSAPP
  if (
    lower.includes('notification') ||
    lower.includes('புஷ்') ||
    lower.includes('whatsapp') ||
    lower.includes('வாட்ஸ்அப்') ||
    lower.includes('offer')
  ) {
    return {
      answer: `🔔 **புஷ் அறிவிப்பு & வாட்ஸ்அப் ஆஃபர் விவரங்கள்**:
- **அதிகாரப்பூர்வ WhatsApp எண்**: **72993 99199** (தினசரி சலுகை தகவல்களுக்கு)
- **இணையதளம்**: **sssmart.in** (SS Super Market)
- **புஷ் அறிவிப்பு வகைகள்**:
  1. 🎆 Special Offers (சிறப்பு சலுகைகள்)
  2. 📢 Upcoming Promotions (வரவிருக்கும் விளம்பரங்கள்)
  3. 🎁 Newly Available Rewards (புதிய பரிசுகள்)
- பயனர்கள் தங்கள் பிரவுசரில் அனுமதித்தால் தானாக அறிவிப்புகள் வந்து சேரும்.`,
      actionCard: 'admin_portal'
    };
  }

  // Default context response pulling all app stats
  return {
    answer: `வணக்கம் பாஸ்! நான் SS Super Market AI உதவியாளர் அனன்யா. 

📊 **உண்மை தரவு அறிக்கை (Real Linked App Data)**:
- வாடிக்கையாளர்கள்: **${data.customers.totalCount} பேர்**
- ஊழியர்கள்: **${data.staff.totalStaff} பேர்** (வருமானம்: ₹2/பொருள் + 150 பொருட்களுக்கு ₹50 போனஸ்)
- மளிகைப் பொருட்கள்: **${data.ecommerce.totalProducts} பொருட்கள்**
- ஸ்கிராட்ச் பில்கள்: **${data.scratchAndBills.totalRedeemed} பில்கள்** (ரூ. ${data.scratchAndBills.totalBillValue.toLocaleString()})
- WhatsApp உதவி: **72993 99199** | இணையம்: **sssmart.in**

மேலே உள்ள 7 AI ஆப்ஷன்களில் எதை வேண்டுமானாலும் தேர்வு செய்யலாம் அல்லது என்ன விவரம் வேண்டும் என்று நேரடியாக கேளுங்கள்!`,
    actionCard: isAdmin ? 'admin_portal' : undefined
  };
}
