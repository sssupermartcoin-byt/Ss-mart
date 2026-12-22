import {
  AdminUser,
  StaffProductUploadPayload,
  StaffTaskSubmission,
  StaffDailyMilestone,
  StaffAccountSummary,
  ShopProduct,
  ShopCategory
} from '../types';
import { addProduct } from './shopEngine';
import { getAdminUsers } from './adminUsers';

function mapToShopCategory(category: string): ShopCategory {
  const c = (category || '').toLowerCase();
  if (c.includes('fruit') || c.includes('veg')) return 'fruits_veggies';
  if (c.includes('dairy') || c.includes('bread') || c.includes('milk') || c.includes('ghee')) return 'dairy_bakery';
  if (c.includes('pooja') || c.includes('festival')) return 'pooja_festival';
  if (
    c.includes('snack') ||
    c.includes('biscuit') ||
    c.includes('beverage') ||
    c.includes('tea') ||
    c.includes('coffee')
  ) {
    return 'snacks_beverages';
  }
  if (c.includes('household') || c.includes('clean')) return 'household_cleaning';
  if (c.includes('personal') || c.includes('beauty') || c.includes('baby')) return 'personal_care';
  return 'grocery_staples';
}

const STAFF_TASKS_STORAGE_KEY = 'ss_staff_task_submissions_v1';
const STAFF_MILESTONES_STORAGE_KEY = 'ss_staff_daily_milestones_v1';

// Seed demo data for rich initial experience
const SEED_TASK_SUBMISSIONS: StaffTaskSubmission[] = [
  {
    id: 'tsk-prod-demo-1',
    staffId: 'usr-karthik',
    staffUsername: 'karthik_pos',
    staffName: 'Karthik S (Billing Staff)',
    taskType: 'products_uploading',
    status: 'approved',
    earningsAmount: 2,
    submittedAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
    dateKey: new Date().toISOString().slice(0, 10),
    reviewedAt: new Date(Date.now() - 3600 * 1000 * 3).toISOString(),
    reviewedBy: 'admin',
    productData: {
      name: 'Aachi Turmeric Powder 100g',
      tamilName: 'ஆச்சி மஞ்சள் தூள் 100கி',
      category: 'Spices & Masalas',
      brand: 'Aachi',
      mrp: 38,
      sellingPrice: 32,
      unit: '100 g',
      stock: 60,
      barcode: '8901725182910',
      imageUrl: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=500&auto=format&fit=crop&q=80',
      description: '100% Pure Agmark grade turmeric powder from Erode'
    }
  },
  {
    id: 'tsk-prod-demo-2',
    staffId: 'usr-karthik',
    staffUsername: 'karthik_pos',
    staffName: 'Karthik S (Billing Staff)',
    taskType: 'products_uploading',
    status: 'approved',
    earningsAmount: 2,
    submittedAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
    dateKey: new Date().toISOString().slice(0, 10),
    reviewedAt: new Date(Date.now() - 3600 * 1000 * 1).toISOString(),
    reviewedBy: 'admin',
    productData: {
      name: 'Fortune Sunlite Refined Sunflower Oil 1L',
      tamilName: 'ஃபார்ச்சூன் சூரியகாந்தி எண்ணெய் 1 லிட்டர்',
      category: 'Oils & Ghee',
      brand: 'Fortune',
      mrp: 155,
      sellingPrice: 139,
      unit: '1 Litre',
      stock: 120,
      barcode: '8906007281029',
      imageUrl: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=500&auto=format&fit=crop&q=80',
      description: 'Enriched with Vitamins A & D, light and healthy cooking oil'
    }
  },
  {
    id: 'tsk-prod-demo-3',
    staffId: 'usr-karthik',
    staffUsername: 'karthik_pos',
    staffName: 'Karthik S (Billing Staff)',
    taskType: 'products_uploading',
    status: 'approved',
    earningsAmount: 2,
    submittedAt: new Date(Date.now() - 3600 * 1000 * 0.5).toISOString(),
    dateKey: new Date().toISOString().slice(0, 10),
    reviewedAt: new Date().toISOString(),
    reviewedBy: 'Direct Instant Live (No Admin Needed)',
    productData: {
      name: 'Tata Salt Vacuum Evaporated Iodised Salt 1kg',
      tamilName: 'டாடா உப்பு 1 கிலோ',
      category: 'Groceries & Staples',
      brand: 'Tata',
      mrp: 28,
      sellingPrice: 26,
      unit: '1 Kg',
      stock: 200,
      barcode: '8901030382910',
      imageUrl: 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=500&auto=format&fit=crop&q=80',
      description: 'Desh Ka Namak, vacuum evaporated pure iodised crystal salt'
    }
  }
];

export function getTodayDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// -------------------------------------------------------------
// GET / SAVE SUBMISSIONS
// -------------------------------------------------------------

export function getStaffTaskSubmissions(): StaffTaskSubmission[] {
  if (typeof window === 'undefined') return SEED_TASK_SUBMISSIONS;
  try {
    const raw = localStorage.getItem(STAFF_TASKS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STAFF_TASKS_STORAGE_KEY, JSON.stringify(SEED_TASK_SUBMISSIONS));
      return SEED_TASK_SUBMISSIONS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      // Auto-approve all staff product uploads: no admin approval needed!
      let modified = false;
      const normalized = parsed.map((s) => {
        if (s.taskType === 'products_uploading' && s.status === 'pending_approval') {
          modified = true;
          return {
            ...s,
            status: 'approved' as const,
            reviewedAt: s.reviewedAt || new Date().toISOString(),
            reviewedBy: s.reviewedBy || 'Direct Instant Live (No Admin Approval Needed)'
          };
        }
        return s;
      });
      if (modified) {
        localStorage.setItem(STAFF_TASKS_STORAGE_KEY, JSON.stringify(normalized));
      }
      return normalized;
    }
    return SEED_TASK_SUBMISSIONS;
  } catch (err) {
    console.error('Failed to get staff task submissions:', err);
    return SEED_TASK_SUBMISSIONS;
  }
}

export function saveStaffTaskSubmissions(submissions: StaffTaskSubmission[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STAFF_TASKS_STORAGE_KEY, JSON.stringify(submissions));
    window.dispatchEvent(new CustomEvent('ss_staff_tasks_changed', { detail: submissions }));
  } catch (err) {
    console.error('Failed to save staff task submissions, attempting storage cleanup:', err);
    try {
      const fallbackPhoto = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
      const sanitized = submissions.slice(0, 50).map((s) => {
        if (s.productData?.imageUrl && s.productData.imageUrl.startsWith('data:image/') && s.productData.imageUrl.length > 1000) {
          return {
            ...s,
            productData: {
              ...s.productData,
              imageUrl: fallbackPhoto
            }
          };
        }
        return s;
      });
      localStorage.setItem(STAFF_TASKS_STORAGE_KEY, JSON.stringify(sanitized));
      window.dispatchEvent(new CustomEvent('ss_staff_tasks_changed', { detail: sanitized }));
    } catch (cleanErr) {
      console.error('Critical quota error in staff submissions:', cleanErr);
    }
  }
}

// -------------------------------------------------------------
// GET / SAVE DAILY MILESTONES (50 PRODUCTS = 50 RS BONUS)
// -------------------------------------------------------------

export function getStaffDailyMilestones(): StaffDailyMilestone[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STAFF_MILESTONES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return [];
  } catch (err) {
    console.error('Failed to get staff daily milestones:', err);
    return [];
  }
}

export function saveStaffDailyMilestones(milestones: StaffDailyMilestone[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STAFF_MILESTONES_STORAGE_KEY, JSON.stringify(milestones));
    window.dispatchEvent(new CustomEvent('ss_staff_milestones_changed', { detail: milestones }));
  } catch (err) {
    console.error('Failed to save staff daily milestones:', err);
  }
}

// -------------------------------------------------------------
// SUBMIT PRODUCT (STAFF TASK: PRODUCTS UPLOADING)
// -------------------------------------------------------------

export function submitStaffProductUpload(
  staff: AdminUser,
  payload: StaffProductUploadPayload
): StaffTaskSubmission {
  const current = getStaffTaskSubmissions();
  const dateKey = getTodayDateKey();
  const submissionId = `tsk-prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  // Automatically publish directly to e-commerce catalog so product is NEVER hidden!
  let published: ShopProduct | undefined;
  const netWeightVal = (payload.netWeight || payload.unit || '1 Pack').trim();
  try {
    published = addProduct({
      name: payload.name.trim(),
      tamilName: (payload.tamilName || payload.name).trim(),
      category: mapToShopCategory(payload.category),
      brand: payload.brand?.trim() || 'SS Super Market',
      mrp: Number(payload.mrp) || 0,
      price: Number(payload.sellingPrice) || 0,
      unit: netWeightVal,
      icon: 'Package',
      imageEmoji: '🛒',
      imageUrl: payload.imageUrl?.trim() || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80',
      description: payload.description?.trim() || `${payload.name} - Fresh retail grocery from SS Super Market.`,
      tamilDescription: `${payload.tamilName || payload.name} - தரமான மளிகைப் பொருள்.`,
      barcode: payload.barcode?.trim() || undefined,
      rating: 4.8,
      reviewCount: 1,
      badge: payload.offersDetails?.trim() || undefined,
      tags: [payload.category.toLowerCase(), 'fresh', 'verified', 'staff_upload', 'new_arrival'],
      variants: [
        {
          id: `var-${Date.now()}`,
          label: netWeightVal,
          price: Number(payload.sellingPrice) || 0,
          mrp: Number(payload.mrp) || 0,
          inStock: (Number(payload.stock) || 0) > 0
        }
      ]
    });
  } catch (err) {
    console.error('Failed to auto-publish staff product to store:', err);
  }

  const submission: StaffTaskSubmission = {
    id: submissionId,
    staffId: staff.id,
    staffUsername: staff.username,
    staffName: staff.fullName || staff.username,
    taskType: 'products_uploading',
    status: 'approved', // Auto-approved and published directly to e-commerce!
    earningsAmount: 2, // 2 Rs per approved product
    submittedAt: new Date().toISOString(),
    reviewedAt: new Date().toISOString(),
    reviewedBy: staff.username,
    approvedProductId: published?.id,
    dateKey,
    productData: {
      ...payload,
      mrp: Number(payload.mrp) || 0,
      sellingPrice: Number(payload.sellingPrice) || 0,
      stock: Number(payload.stock) || 0
    }
  };

  const updated = [submission, ...current];
  saveStaffTaskSubmissions(updated);

  // Check 150-Product Daily Milestone
  // Requirement: "task to one product to 2 Rs only 150 product upload panitaa 50rs bonus one day ku"
  const targetDateKey = submission.dateKey;
  const staffApprovedTodayCount = updated.filter(
    (s) => s.staffId === staff.id && s.dateKey === targetDateKey && s.status === 'approved'
  ).length;

  if (staffApprovedTodayCount >= 150) {
    const milestones = getStaffDailyMilestones();
    const alreadyAwarded = milestones.some(
      (m) => m.staffId === staff.id && m.dateKey === targetDateKey
    );

    if (!alreadyAwarded) {
      const newMilestone: StaffDailyMilestone = {
        id: `milestone-${staff.id}-${targetDateKey}`,
        staffId: staff.id,
        staffUsername: staff.username,
        staffName: staff.fullName || staff.username,
        dateKey: targetDateKey,
        approvedCount: staffApprovedTodayCount,
        bonusAmount: 50, // 50 Rs 1-Day salary bonus for 150 products
        awardedAt: new Date().toISOString()
      };
      milestones.push(newMilestone);
      saveStaffDailyMilestones(milestones);
    }
  }

  return submission;
}

// -------------------------------------------------------------
// APPROVE / REJECT SUBMISSION (ADMIN REVIEW)
// -------------------------------------------------------------

export function approveStaffSubmission(
  submissionId: string,
  adminUsername: string = 'admin',
  publishToStoreCatalog: boolean = true
): {
  success: boolean;
  submission?: StaffTaskSubmission;
  milestoneUnlocked: boolean;
  bonusAmount: number;
  publishedProduct?: ShopProduct;
  error?: string;
} {
  const submissions = getStaffTaskSubmissions();
  const index = submissions.findIndex((s) => s.id === submissionId);
  if (index === -1) {
    return { success: false, milestoneUnlocked: false, bonusAmount: 0, error: 'Submission not found' };
  }

  const sub = submissions[index];
  if (sub.status === 'approved') {
    return { success: true, submission: sub, milestoneUnlocked: false, bonusAmount: 0 };
  }

  let published: ShopProduct | undefined;

  // If product data exists, publish to the store inventory if requested
  if (publishToStoreCatalog && sub.productData) {
    const p = sub.productData;
    try {
      published = addProduct({
        name: p.name,
        tamilName: p.tamilName || p.name,
        category: mapToShopCategory(p.category),
        brand: p.brand || 'SS Super Market',
        mrp: p.mrp,
        price: p.sellingPrice,
        unit: p.unit || '1 Pack',
        icon: 'ShoppingBag',
        imageEmoji: '🛒',
        imageUrl: p.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80',
        rating: 4.8,
        reviewCount: 1,
        barcode: p.barcode || undefined,
        description: p.description || `${p.name} available at SS Super Market. Fresh & quality guaranteed.`,
        tags: [p.category.toLowerCase(), 'fresh', 'verified', 'staff_upload'],
        variants: [
          {
            id: `var-${Date.now()}`,
            label: p.unit || 'Standard Pack',
            price: p.sellingPrice,
            mrp: p.mrp,
            inStock: p.stock > 0
          }
        ]
      });
    } catch (e) {
      console.error('Failed to auto-publish product to store catalog:', e);
    }
  }

  // Update submission status
  sub.status = 'approved';
  sub.reviewedAt = new Date().toISOString();
  sub.reviewedBy = adminUsername;
  if (published) {
    sub.approvedProductId = published.id;
  }
  submissions[index] = sub;
  saveStaffTaskSubmissions(submissions);

  // Check 150-Product Daily Milestone
  // Requirement: "task to one product to 2 Rs only 150 product upload panitaa 50rs bonus one day ku"
  let milestoneUnlocked = false;
  let bonusAmount = 0;

  const targetDateKey = sub.dateKey;
  const staffApprovedTodayCount = submissions.filter(
    (s) => s.staffId === sub.staffId && s.dateKey === targetDateKey && s.status === 'approved'
  ).length;

  if (staffApprovedTodayCount >= 150) {
    const milestones = getStaffDailyMilestones();
    const alreadyAwarded = milestones.some(
      (m) => m.staffId === sub.staffId && m.dateKey === targetDateKey
    );

    if (!alreadyAwarded) {
      const newMilestone: StaffDailyMilestone = {
        id: `milestone-${sub.staffId}-${targetDateKey}`,
        staffId: sub.staffId,
        staffUsername: sub.staffUsername,
        staffName: sub.staffName,
        dateKey: targetDateKey,
        approvedCount: staffApprovedTodayCount,
        bonusAmount: 50, // 50 Rs 1-Day salary bonus for 150 products
        awardedAt: new Date().toISOString()
      };
      milestones.push(newMilestone);
      saveStaffDailyMilestones(milestones);
      milestoneUnlocked = true;
      bonusAmount = 50;
    }
  }

  return {
    success: true,
    submission: sub,
    milestoneUnlocked,
    bonusAmount,
    publishedProduct: published
  };
}

export function rejectStaffSubmission(
  submissionId: string,
  reason: string,
  adminUsername: string = 'admin'
): boolean {
  const submissions = getStaffTaskSubmissions();
  const index = submissions.findIndex((s) => s.id === submissionId);
  if (index === -1) return false;

  submissions[index].status = 'rejected';
  submissions[index].rejectionReason = reason || 'Product details incorrect or duplicate';
  submissions[index].reviewedAt = new Date().toISOString();
  submissions[index].reviewedBy = adminUsername;

  saveStaffTaskSubmissions(submissions);
  return true;
}

export function batchApproveStaffSubmissions(
  submissionIds: string[],
  adminUsername: string = 'admin'
): { approvedCount: number; milestonesAwarded: number } {
  let approvedCount = 0;
  let milestonesAwarded = 0;

  submissionIds.forEach((id) => {
    const res = approveStaffSubmission(id, adminUsername, true);
    if (res.success) {
      approvedCount += 1;
      if (res.milestoneUnlocked) {
        milestonesAwarded += 1;
      }
    }
  });

  return { approvedCount, milestonesAwarded };
}

// -------------------------------------------------------------
// ACCOUNT & EARNINGS SUMMARIES
// -------------------------------------------------------------

export function getStaffAccountSummary(
  staffId: string,
  staffUsername: string,
  staffName: string
): StaffAccountSummary {
  const submissions = getStaffTaskSubmissions();
  const milestones = getStaffDailyMilestones();
  const todayKey = getTodayDateKey();

  const userSubmissions = submissions.filter(
    (s) => s.staffId === staffId || s.staffUsername.toLowerCase() === staffUsername.toLowerCase()
  );

  const approvedSubmissions = userSubmissions.filter((s) => s.status === 'approved');
  const pendingSubmissions = userSubmissions.filter((s) => s.status === 'pending_approval');
  const rejectedSubmissions = userSubmissions.filter((s) => s.status === 'rejected');

  const todaySubmissions = userSubmissions.filter((s) => s.dateKey === todayKey);
  const todayApproved = todaySubmissions.filter((s) => s.status === 'approved');

  // Milestone bonuses for this staff
  const userMilestones = milestones.filter(
    (m) => m.staffId === staffId || m.staffUsername.toLowerCase() === staffUsername.toLowerCase()
  );
  const totalMilestoneBonus = userMilestones.reduce((acc, m) => acc + (m.bonusAmount || 0), 0);

  const todayMilestone = userMilestones.find((m) => m.dateKey === todayKey);
  const todayMilestoneBonus = todayMilestone ? todayMilestone.bonusAmount : 0;
  const todayMilestoneUnlocked = Boolean(todayMilestone) || todayApproved.length >= 150;

  // Earnings calculations:
  // Approved product uploads = 2 Rs per approved product
  const approvedProductsEarnings = approvedSubmissions.length * 2;
  const totalApprovedEarnings = approvedProductsEarnings + totalMilestoneBonus;

  const todayApprovedProductsEarnings = todayApproved.length * 2;
  const todayEarnings = todayApprovedProductsEarnings + todayMilestoneBonus;

  const pendingAmount = pendingSubmissions.length * 2;

  return {
    staffId,
    staffUsername,
    staffName,
    totalApprovedEarnings,
    todayEarnings,
    pendingAmount,
    totalUploaded: userSubmissions.length,
    totalApproved: approvedSubmissions.length,
    totalPending: pendingSubmissions.length,
    totalRejected: rejectedSubmissions.length,
    todayApprovedCount: todayApproved.length,
    todaySubmittedCount: todaySubmissions.length,
    todayMilestoneUnlocked,
    todayMilestoneBonus,
    walletBalance: totalApprovedEarnings
  };
}

export function getAllStaffAccountsSummary(): StaffAccountSummary[] {
  const users = getAdminUsers();
  const submissions = getStaffTaskSubmissions();

  // Find all distinct staff accounts (from user list or task submissions)
  const staffMap = new Map<string, { id: string; username: string; name: string }>();

  users.forEach((u) => {
    staffMap.set(u.id, {
      id: u.id,
      username: u.username,
      name: u.fullName || u.username
    });
  });

  submissions.forEach((s) => {
    if (!staffMap.has(s.staffId)) {
      staffMap.set(s.staffId, {
        id: s.staffId,
        username: s.staffUsername,
        name: s.staffName
      });
    }
  });

  return Array.from(staffMap.values()).map((st) =>
    getStaffAccountSummary(st.id, st.username, st.name)
  );
}

// -------------------------------------------------------------
// CSV EXPORT FOR STAFF TASKS & SALARY PAYOUTS
// -------------------------------------------------------------

export function exportStaffEarningsToCSV(summaries: StaffAccountSummary[]): void {
  if (summaries.length === 0) return;
  const headers = [
    'Staff Name',
    'Username',
    'Total Uploaded',
    'Approved Products',
    'Approved Upload Salary (₹2/item)',
    'Daily 150 Milestone Bonuses (₹50)',
    'Total Salary Earned (₹)',
    'Pending Approval Count',
    'Pending Amount (₹)',
    'Today Approved Count',
    'Today Earnings (₹)'
  ];

  const rows = summaries.map((s) => [
    `"${s.staffName.replace(/"/g, '""')}"`,
    `"${s.staffUsername}"`,
    s.totalUploaded,
    s.totalApproved,
    `₹${s.totalApproved * 2}`,
    `₹${s.totalApprovedEarnings - s.totalApproved * 2}`,
    `₹${s.totalApprovedEarnings}`,
    s.totalPending,
    `₹${s.pendingAmount}`,
    s.todayApprovedCount,
    `₹${s.todayEarnings}`
  ]);

  const csvContent =
    'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `SS_Super_Market_Staff_Salary_${getTodayDateKey()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
