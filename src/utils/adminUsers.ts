import { AdminUser, AdminUserRole, AdminModulePermission } from '../types';

export interface ModulePermissionMeta {
  id: AdminModulePermission;
  name: string;
  tamilName: string;
  description: string;
  category: string;
  badgeColor: string;
}

export const ADMIN_MODULE_PERMISSIONS: ModulePermissionMeta[] = [
  {
    id: 'bills',
    name: 'Redeemed Bills & Claims',
    tamilName: 'பரிசு பில்கள் & க்ளெய்ம்',
    description: 'Verify scratch bills, process prize redemptions, counter lookup and CSV export',
    category: 'Scratch & Win',
    badgeColor: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200'
  },
  {
    id: 'ecommerce',
    name: 'SS Mart Seller Hub & Orders',
    tamilName: 'பொருட்கள் & ஆர்டர்கள்',
    description: 'Manage store products, wholesale rates, barcodes, batch/expiry & fulfill orders',
    category: 'E-Commerce',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  {
    id: 'customers',
    name: 'Customer Accounts & Wallets',
    tamilName: 'வாடிக்கையாளர் கணக்குகள்',
    description: 'Manage customer accounts, reward coin balances, offline bill-to-points approvals',
    category: 'CRM',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  {
    id: 'napkins',
    name: 'Free Napkin Scheme Care',
    tamilName: 'இலவச நாப்கின் திட்டம்',
    description: 'Process monthly women sanitary napkin orders, courier tracking & deliveries',
    category: 'CSR Care',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200'
  },
  {
    id: 'slideshow',
    name: 'Slideshow & Banners',
    tamilName: 'விளம்பர பேனர்கள்',
    description: 'Update customer homepage promotional banners, autoplay speed & seasonal specials',
    category: 'Marketing',
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200'
  },
  {
    id: 'notifications',
    name: 'Push Notifications & Alerts',
    tamilName: 'புஷ் அறிவிப்புகள்',
    description: 'Send broadcast push announcements, festival alerts, and custom customer messages',
    category: 'Marketing',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  {
    id: 'subscribers',
    name: 'WhatsApp Club & Marketing',
    tamilName: 'வாட்ஸ்அப் சந்தாதாரர்கள்',
    description: 'Opted-in WhatsApp subscriber lists, download CSV contacts & direct chat links',
    category: 'Marketing',
    badgeColor: 'bg-teal-50 text-teal-700 border-teal-200'
  },
  {
    id: 'domain',
    name: 'Domain & Store Settings',
    tamilName: 'டொமைன் & கடை அமைப்புகள்',
    description: 'DNS configuration for sssmart.in, PWA installation settings & business details',
    category: 'System',
    badgeColor: 'bg-slate-100 text-slate-700 border-slate-200'
  },
  {
    id: 'users',
    name: 'User & Staff Management',
    tamilName: 'பயனாளர் & பணியாளர் மேலாண்மை',
    description: 'Create user IDs, configure passwords, and assign role access permissions',
    category: 'Administration',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200'
  },
  {
    id: 'pos',
    name: 'POS Billing Counter & Register',
    tamilName: 'பில்லிங் கவுண்டர் (POS Register)',
    description: 'Supermarket checkout counter, barcode scanner, loyalty lookup, GPay/cash & thermal bill print',
    category: 'POS Billing',
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-300'
  },
  {
    id: 'tasks',
    name: 'Staff Tasks & Salary Earnings',
    tamilName: 'பணியாளர் பணிகள் & ஊதியம்',
    description: 'Product uploading (₹2/item, ₹50 bonus for 50/day), layer making, voice over & staff salary account',
    category: 'Staff Operations',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-300'
  },
  {
    id: 'staff',
    name: 'Staff Hub & Remuneration',
    tamilName: 'பணியாளர் மையம் & ஊதியம்',
    description: 'Staff approvals, salary payouts, granular permissions, bank accounts & staff management in one place',
    category: 'Staff Operations',
    badgeColor: 'bg-indigo-50 text-indigo-800 border-indigo-300'
  }
];

export interface RoleMeta {
  role: AdminUserRole;
  name: string;
  tamilName: string;
  badge: string;
  defaultPermissions: AdminModulePermission[];
}

export const ADMIN_ROLES: RoleMeta[] = [
  {
    role: 'super_admin',
    name: 'Super Administrator',
    tamilName: 'முழு நிர்வாகி (Super Admin)',
    badge: 'bg-red-100 text-red-800 border-red-200',
    defaultPermissions: ['bills', 'ecommerce', 'customers', 'napkins', 'slideshow', 'notifications', 'subscribers', 'domain', 'users', 'pos', 'tasks', 'staff']
  },
  {
    role: 'store_manager',
    name: 'Store Manager',
    tamilName: 'கடை மேலாளர் (Store Manager)',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    defaultPermissions: ['bills', 'ecommerce', 'customers', 'napkins', 'slideshow', 'notifications', 'subscribers', 'domain', 'pos', 'tasks', 'staff']
  },
  {
    role: 'billing_staff',
    name: 'Billing & Cashier Staff',
    tamilName: 'பில்லிங் காசாளர் (Billing Operator)',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    defaultPermissions: ['pos', 'bills', 'customers', 'tasks']
  },
  {
    role: 'order_fulfillment',
    name: 'Order & Delivery Staff',
    tamilName: 'ஆர்டர் & டெலிவரி பணியாளர்',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    defaultPermissions: ['ecommerce', 'napkins', 'tasks']
  },
  {
    role: 'marketing_staff',
    name: 'Marketing & Promotions',
    tamilName: 'விளம்பர & மார்க்கெட்டிங்',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    defaultPermissions: ['slideshow', 'notifications', 'subscribers', 'tasks']
  },
  {
    role: 'custom',
    name: 'Custom Access',
    tamilName: 'தனிப்பயன் அனுமதி (Custom)',
    badge: 'bg-slate-100 text-slate-800 border-slate-200',
    defaultPermissions: ['pos', 'bills']
  }
];

const ADMIN_USERS_STORAGE_KEY = 'ss_super_market_admin_users_v2';
const CURRENT_ADMIN_USER_KEY = 'ss_super_market_current_admin_user_v2';

export const MASTER_SUPER_ADMIN: AdminUser = {
  id: 'usr-master-1',
  username: 'admin',
  password: '***',
  fullName: 'Master Admin (SS Owner)',
  phone: '7299399199',
  email: 'sssupermart.co.in@gmail.com',
  role: 'super_admin',
  permissions: ['bills', 'ecommerce', 'customers', 'napkins', 'slideshow', 'notifications', 'subscribers', 'domain', 'users', 'pos', 'tasks', 'staff'],
  isSuperAdmin: true,
  status: 'active',
  createdAt: '2026-01-01T00:00:00.000Z',
  notes: 'Primary Master Administrator Account (SS Super Market Owner)',
  department: 'Administration & Ownership',
  shift: 'Full Day Master Operations',
  baseSalary: 50000,
  salaryType: 'monthly'
};

const DEFAULT_USERS_SEED: AdminUser[] = [
  MASTER_SUPER_ADMIN,
  {
    id: 'usr-demo-billing',
    username: 'karthik_pos',
    password: 'ss1234',
    fullName: 'Karthik Raja',
    phone: '9842012345',
    email: 'karthik.billing@sssmart.in',
    role: 'billing_staff',
    permissions: ['pos', 'bills', 'customers', 'tasks'],
    isSuperAdmin: false,
    status: 'active',
    createdAt: '2026-08-15T10:30:00.000Z',
    lastLoginAt: '2026-09-10T09:15:00.000Z',
    notes: 'Counter 1 Morning Billing Operator',
    department: 'Billing Counter',
    shift: 'Morning Shift (8 AM - 4 PM)',
    baseSalary: 14000,
    salaryType: 'monthly',
    joiningDate: '2026-01-10',
    aadhaarNumber: 'XXXX-XXXX-8921',
    bankDetails: {
      bankName: 'HDFC Bank',
      accountNumber: '50100492817291',
      ifscCode: 'HDFC0001829',
      accountHolder: 'Karthik Raja S',
      branch: 'Main Branch',
      upiId: 'karthik.raja@okhdfcbank'
    },
    emergencyContact: {
      name: 'Selvam R (Father)',
      relation: 'Father',
      phone: '9842099999'
    }
  },
  {
    id: 'usr-demo-mgr',
    username: 'meena_manager',
    password: 'mgr5678',
    fullName: 'Meenakshi Sundaram',
    phone: '9842098765',
    email: 'manager.meena@sssmart.in',
    role: 'store_manager',
    permissions: ['bills', 'ecommerce', 'customers', 'napkins', 'slideshow', 'notifications', 'subscribers', 'domain', 'pos', 'tasks', 'staff'],
    isSuperAdmin: false,
    status: 'active',
    createdAt: '2026-08-20T11:00:00.000Z',
    lastLoginAt: '2026-09-11T08:20:00.000Z',
    notes: 'Store inventory & operational supervisor',
    department: 'Operations & Floor Management',
    shift: 'General Shift (9 AM - 9 PM)',
    baseSalary: 22000,
    salaryType: 'monthly',
    joiningDate: '2025-11-01',
    aadhaarNumber: 'XXXX-XXXX-4412',
    bankDetails: {
      bankName: 'State Bank of India (SBI)',
      accountNumber: '3049182749102',
      ifscCode: 'SBIN0000842',
      accountHolder: 'Meenakshi Sundaram M',
      branch: 'Town Bazaar Branch',
      upiId: 'meena.mgr@sbi'
    },
    emergencyContact: {
      name: 'Sundaram (Spouse)',
      relation: 'Spouse',
      phone: '9842088888'
    }
  }
];

export const getAdminUsers = (): AdminUser[] => {
  if (typeof window === 'undefined') return DEFAULT_USERS_SEED;
  try {
    let raw = localStorage.getItem(ADMIN_USERS_STORAGE_KEY);
    
    // Check legacy storage keys if v2 is empty
    if (!raw) {
      const legacyRaw = localStorage.getItem('ss_super_market_admin_users') || localStorage.getItem('ss_admin_users');
      if (legacyRaw) {
        raw = legacyRaw;
        try {
          localStorage.setItem(ADMIN_USERS_STORAGE_KEY, legacyRaw);
        } catch {
          // ignore
        }
      }
    }

    if (!raw) {
      localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(DEFAULT_USERS_SEED));
      return DEFAULT_USERS_SEED;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(DEFAULT_USERS_SEED));
      return DEFAULT_USERS_SEED;
    }

    // Sanitize and ensure every user has valid role, permissions array, and status
    let modified = false;
    const sanitized: AdminUser[] = parsed.map((u: any) => {
      const role: AdminUserRole = u.role || 'billing_staff';
      const roleDef = ADMIN_ROLES.find((r) => r.role === role);
      const isSuper = u.isSuperAdmin || role === 'super_admin' || u.username?.toLowerCase() === 'admin';
      
      const permissions: AdminModulePermission[] = Array.isArray(u.permissions) && u.permissions.length > 0
        ? (isSuper ? MASTER_SUPER_ADMIN.permissions : u.permissions)
        : (roleDef?.defaultPermissions || ['bills', 'pos']);

      if (!u.status) modified = true;
      if (!u.permissions || u.permissions.length === 0) modified = true;

      return {
        ...u,
        username: (u.username || '').trim().toLowerCase(),
        password: (u.password || '').trim(),
        fullName: u.fullName || u.username || 'Staff Member',
        role,
        permissions,
        isSuperAdmin: isSuper,
        status: u.status || 'active'
      };
    });

    // Ensure master admin is always present and has full super_admin access
    const hasMaster = sanitized.some((u: AdminUser) => u.username.toLowerCase() === 'admin' || u.isSuperAdmin);
    if (!hasMaster) {
      sanitized.unshift(MASTER_SUPER_ADMIN);
      modified = true;
    }

    if (modified) {
      localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(sanitized));
    }

    return sanitized;
  } catch (err) {
    console.error('Failed to load admin users:', err);
    return DEFAULT_USERS_SEED;
  }
};

export const saveAdminUsers = (users: AdminUser[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(users));
  } catch (err) {
    console.error('Failed to save admin users:', err);
  }
};

export const createAdminUser = (
  userData: Omit<AdminUser, 'id' | 'createdAt'>
): { success: boolean; user?: AdminUser; error?: string } => {
  const users = getAdminUsers();
  const cleanUsername = userData.username.trim().toLowerCase();

  if (!cleanUsername) {
    return { success: false, error: 'User ID (Username) is required.' };
  }

  if (cleanUsername.length < 3) {
    return { success: false, error: 'User ID must be at least 3 characters long.' };
  }

  // Check duplicate username
  const exists = users.some((u) => u.username.toLowerCase() === cleanUsername);
  if (exists) {
    return { success: false, error: `User ID "${cleanUsername}" already exists. Please choose a different User ID.` };
  }

  if (!userData.password.trim()) {
    return { success: false, error: 'Password is required.' };
  }

  if (!userData.fullName.trim()) {
    return { success: false, error: 'Staff Full Name is required.' };
  }

  if (!userData.permissions || userData.permissions.length === 0) {
    return { success: false, error: 'Please select at least one module access permission.' };
  }

  const newUser: AdminUser = {
    ...userData,
    id: `usr-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    username: cleanUsername,
    password: userData.password.trim(),
    fullName: userData.fullName.trim(),
    phone: userData.phone?.trim() || undefined,
    email: userData.email?.trim() || undefined,
    isSuperAdmin: userData.role === 'super_admin',
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveAdminUsers(users);

  // Sync to server backend in background so cross-device login works immediately
  if (typeof window !== 'undefined') {
    fetch('/api/staff/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUser)
    }).catch(() => {});
  }

  return { success: true, user: newUser };
};

export const updateAdminUser = (
  id: string,
  updates: Partial<AdminUser>
): { success: boolean; user?: AdminUser; error?: string } => {
  const users = getAdminUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) {
    return { success: false, error: 'User not found.' };
  }

  const existing = users[idx];

  // If changing username, check uniqueness
  if (updates.username && updates.username.trim().toLowerCase() !== existing.username.toLowerCase()) {
    const cleanUsername = updates.username.trim().toLowerCase();
    const duplicate = users.some((u) => u.id !== id && u.username.toLowerCase() === cleanUsername);
    if (duplicate) {
      return { success: false, error: `User ID "${cleanUsername}" is already taken.` };
    }
    updates.username = cleanUsername;
  }

  // Master admin protection
  if (existing.isSuperAdmin && updates.status === 'inactive') {
    return { success: false, error: 'Master Admin account cannot be deactivated.' };
  }

  const updated: AdminUser = {
    ...existing,
    ...updates,
    permissions: updates.permissions || existing.permissions
  };

  users[idx] = updated;
  saveAdminUsers(users);

  // Sync updated staff to server store in background
  if (typeof window !== 'undefined') {
    fetch('/api/staff/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    }).catch(() => {});

    if (updates.status) {
      fetch('/api/staff/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: updated.id, status: updates.status })
      }).catch(() => {});
    }

    window.dispatchEvent(new CustomEvent('ss_staff_users_synced', { detail: users }));
  }

  // If currently logged in user is updated, refresh active session
  const current = getCurrentAdminUser();
  if (current && current.id === id) {
    setCurrentAdminUser(updated);
  }

  return { success: true, user: updated };
};

export const deleteAdminUser = (id: string): { success: boolean; error?: string } => {
  const users = getAdminUsers();
  const user = users.find((u) => u.id === id);

  if (!user) {
    return { success: false, error: 'User not found.' };
  }

  if (user.isSuperAdmin || user.username.toLowerCase() === 'admin') {
    return { success: false, error: 'Primary Master Admin account cannot be deleted.' };
  }

  const filtered = users.filter((u) => u.id !== id);
  saveAdminUsers(filtered);

  return { success: true };
};

export const toggleAdminUserStatus = (id: string): { success: boolean; user?: AdminUser; error?: string } => {
  const users = getAdminUsers();
  const user = users.find((u) => u.id === id);
  if (!user) {
    return { success: false, error: 'User not found.' };
  }
  if (user.isSuperAdmin) {
    return { success: false, error: 'Master Super Admin cannot be deactivated.' };
  }

  const newStatus: 'active' | 'inactive' = user.status === 'active' ? 'inactive' : 'active';
  return updateAdminUser(id, { status: newStatus });
};

// ==================== STORE ADMIN CONTACT DETAILS ====================

export const STORE_ADMIN_CONTACT = {
  name: 'Nawaz (Store Owner & Master Administrator)',
  phone: '7299399199',
  formattedPhone: '+91 72993 99199',
  secondaryPhone: '7299399199',
  formattedSecondaryPhone: '+91 72993 99199',
  whatsappNumber: '917299399199',
  email: 'sssupermart.co.in@gmail.com',
  storeName: 'SS Super Market',
  helpMessage: 'கடவுச்சொல்லை மீட்டமைக்க அல்லது உங்கள் கணக்கு அனுமதியைப் பெற நிர்வாகியை நேரடியாக அழைக்கவும்.'
};

// ==================== NEW STAFF SELF-REGISTRATION & APPROVALS ====================

export interface StaffRegistrationInput {
  fullName: string;
  phone: string;
  password: string;
  preferredRole?: AdminUserRole;
  notes?: string;
}

export const registerStaffUser = (
  input: StaffRegistrationInput
): { success: boolean; user?: AdminUser; error?: string } => {
  const users = getAdminUsers();
  const cleanName = input.fullName.trim();
  const cleanPhone = input.phone.replace(/[^0-9]/g, '').trim();
  const cleanPassword = input.password.trim();

  if (!cleanName || cleanName.length < 2) {
    return { success: false, error: 'தயவுசெய்து உங்கள் முழு பெயரை உள்ளிடவும் (Full Name is required).' };
  }

  if (!cleanPhone || cleanPhone.length < 10) {
    return { success: false, error: 'சரியான 10 இலக்க மொபைல் எண்ணை உள்ளிடவும் (Valid 10-digit mobile number required).' };
  }

  if (!cleanPassword || cleanPassword.length < 4) {
    return { success: false, error: 'கடவுச்சொல் குறைந்தது 4 எழுத்துக்கள் இருக்க வேண்டும் (Password must be at least 4 chars).' };
  }

  // Check duplicate phone or username
  const existing = users.find((u) => {
    const p = (u.phone || '').replace(/[^0-9]/g, '');
    return (p && p === cleanPhone) || u.username.toLowerCase() === cleanPhone.toLowerCase();
  });

  if (existing) {
    if (existing.status === 'pending_approval') {
      return {
        success: false,
        error: 'இந்த மொபைல் எண் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது. நிர்வாகியின் அனுமதிக்காக காத்திருக்கிறது (Already registered. Pending Admin approval).'
      };
    }
    return {
      success: false,
      error: 'இந்த மொபைல் எண் ஏற்கனவே அங்கீகரிக்கப்பட்ட கணக்கில் உள்ளது (Phone already registered). உள்நுழையவும் அல்லது கடவுச்சொல் மறந்தால் நிர்வாகியை அழைக்கவும்.'
    };
  }

  // Use phone number as the primary easy-to-remember user ID
  let chosenUsername = cleanPhone;
  if (users.some((u) => u.username.toLowerCase() === chosenUsername)) {
    chosenUsername = `staff_${cleanPhone.slice(-6)}`;
  }

  const newUser: AdminUser = {
    id: `usr-reg-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    username: chosenUsername,
    password: cleanPassword,
    fullName: cleanName,
    phone: cleanPhone,
    role: input.preferredRole || 'billing_staff',
    permissions: ['pos', 'bills', 'tasks'],
    isSuperAdmin: false,
    status: 'pending_approval',
    createdAt: new Date().toISOString(),
    notes: input.notes?.trim() || 'New Staff Self-Registration via App (புதிய பணியாளர் விண்ணப்பம்)'
  };

  users.push(newUser);
  saveAdminUsers(users);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ss_staff_registered', { detail: newUser }));
  }

  return { success: true, user: newUser };
};

export const approveStaffUser = (
  id: string,
  adminUsername: string = 'admin',
  customRole?: AdminUserRole,
  customPermissions?: AdminModulePermission[]
): { success: boolean; user?: AdminUser; error?: string } => {
  const users = getAdminUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) {
    return { success: false, error: 'Staff registration request not found.' };
  }

  const existing = users[idx];
  const role: AdminUserRole = customRole || existing.role || 'billing_staff';
  const roleMeta = ADMIN_ROLES.find((r) => r.role === role);

  const permissions = customPermissions || (
    existing.permissions && existing.permissions.length > 0
      ? existing.permissions
      : (roleMeta?.defaultPermissions || ['pos', 'bills', 'tasks'])
  );

  // Guarantee staff has 'tasks' permission for uploading products & earning salary
  const finalPermissions: AdminModulePermission[] = permissions.includes('tasks')
    ? permissions
    : [...permissions, 'tasks'];

  const updated: AdminUser = {
    ...existing,
    role,
    permissions: finalPermissions,
    status: 'active',
    approvedAt: new Date().toISOString(),
    approvedBy: adminUsername
  };

  users[idx] = updated;
  saveAdminUsers(users);

  // Sync approval to server store in background so login works on any device
  if (typeof window !== 'undefined') {
    fetch('/api/staff/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: updated.id,
        role,
        permissions: finalPermissions,
        adminUsername,
        staffUser: updated
      })
    }).catch(() => {});
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ss_staff_approved', { detail: updated }));
  }

  return { success: true, user: updated };
};

export const rejectStaffUser = (id: string): { success: boolean; error?: string } => {
  const users = getAdminUsers();
  const user = users.find((u) => u.id === id);
  if (!user) {
    return { success: false, error: 'Staff record not found.' };
  }
  if (user.isSuperAdmin) {
    return { success: false, error: 'Cannot reject Master Super Admin.' };
  }

  const filtered = users.filter((u) => u.id !== id);
  saveAdminUsers(filtered);

  if (typeof window !== 'undefined') {
    fetch('/api/staff/reject', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    }).catch(() => {});
    window.dispatchEvent(new CustomEvent('ss_staff_rejected', { detail: { id } }));
  }

  return { success: true };
};

export const getPendingStaffUsers = (): AdminUser[] => {
  const users = getAdminUsers();
  return users.filter((u) => u.status === 'pending_approval');
};

export const getPendingStaffCount = (): number => {
  return getPendingStaffUsers().length;
};

// ==================== AUTHENTICATION ====================

export const authenticateAdminUser = (
  usernameOrPassword: string,
  optionalPassword?: string
): { success: boolean; user?: AdminUser; error?: string; isPendingApproval?: boolean } => {
  const users = getAdminUsers();

  // Single-argument admin login is verified server-side via /api/staff/login
  if (optionalPassword === undefined) {
    return { success: false, error: 'Incorrect credentials. Please enter your User ID/Phone and password.' };
  }

  const inputUsername = usernameOrPassword.trim().toLowerCase();
  const inputPassword = optionalPassword.trim();

  // Find user by username, phone number (last 10 digits), full name, or ID
  const cleanInputDigits = inputUsername.replace(/[^0-9]/g, '');
  const cleanPhone10 = cleanInputDigits.length >= 7 ? cleanInputDigits.slice(-10) : '';

  const user = users.find((u) => {
    const uName = (u.username || '').trim().toLowerCase();
    const uPhoneDigits = (u.phone || '').replace(/[^0-9]/g, '').slice(-10);
    const uNameDigits = uName.replace(/[^0-9]/g, '').slice(-10);
    const uId = (u.id || '').toLowerCase();
    const uFullName = (u.fullName || '').trim().toLowerCase();

    // 1. Direct username or ID match
    if (uName === inputUsername || uId === inputUsername) return true;
    // 2. Phone match by last 10 digits
    if (cleanPhone10.length >= 7 && (uPhoneDigits === cleanPhone10 || uNameDigits === cleanPhone10)) return true;
    // 3. Full name match or starts with
    if (uFullName === inputUsername || (inputUsername.length >= 3 && uFullName.startsWith(inputUsername))) return true;

    return false;
  });

  if (!user) {
    return { success: false, error: `No staff account found with "${usernameOrPassword.trim()}". Please verify your Phone / User ID or register.` };
  }

  // Check pending approval
  if (user.status === 'pending_approval') {
    return {
      success: false,
      isPendingApproval: true,
      error: 'உங்கள் கணக்கு நிர்வாகியின் அனுமதிக்காக காத்திருக்கிறது (Account Pending Admin Approval). நிர்வாகி அனுமதித்த பிறகு உள்நுழைய முடியும். உதவிக்கு நிர்வாகியை அழைக்கவும்.'
    };
  }

  if (user.status === 'inactive') {
    return { success: false, error: 'This staff account is currently deactivated. Please contact the store administrator.' };
  }

  if (user.isSuperAdmin || user.role === 'super_admin') {
    return { success: false, error: 'Admin verification requires server authentication. Please try again.' };
  }

  // Check staff password
  const isPasswordMatch = user.password.trim() === inputPassword;
  if (!isPasswordMatch) {
    return { success: false, error: 'தவறான கடவுச்சொல் (Incorrect password). Please try again or Call Admin to reset.' };
  }

  // Successful login
  updateAdminUser(user.id, { lastLoginAt: new Date().toISOString() });
  const freshUser = { ...user, lastLoginAt: new Date().toISOString() };
  setCurrentAdminUser(freshUser);

  return { success: true, user: freshUser };
};

export const getCurrentAdminUser = (): AdminUser | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(CURRENT_ADMIN_USER_KEY) || localStorage.getItem(CURRENT_ADMIN_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    return null;
  }
};

export const setCurrentAdminUser = (user: AdminUser | null): void => {
  if (typeof window === 'undefined') return;
  try {
    if (!user) {
      sessionStorage.removeItem(CURRENT_ADMIN_USER_KEY);
      localStorage.removeItem(CURRENT_ADMIN_USER_KEY);
    } else {
      const serialized = JSON.stringify(user);
      sessionStorage.setItem(CURRENT_ADMIN_USER_KEY, serialized);
      localStorage.setItem(CURRENT_ADMIN_USER_KEY, serialized);
    }
    window.dispatchEvent(new CustomEvent('ss_admin_auth_changed', { detail: user }));
  } catch (err) {
    console.error('Failed to store current admin user:', err);
  }
};

export const clearCurrentAdminUser = (): void => {
  setCurrentAdminUser(null);
  window.dispatchEvent(new CustomEvent('ss_admin_auth_changed', { detail: null }));
};

export const hasPermission = (user: AdminUser | null | undefined, permission: AdminModulePermission): boolean => {
  if (!user) return false;
  // All staff and administrators have access to staff tasks & remuneration
  if (permission === 'tasks') return true;

  if (user.isSuperAdmin || user.role === 'super_admin' || user.username?.toLowerCase() === 'admin') return true;

  // Staff Hub & Users Management permission
  if (permission === 'staff') {
    return user.role === 'store_manager' || (user.permissions?.includes('staff') ?? false);
  }

  // Role-based automatic fallback for maximum compatibility between old and new staff accounts
  if (user.role === 'store_manager' && permission !== 'users') return true;
  if (user.role === 'billing_staff' && (permission === 'pos' || permission === 'bills' || permission === 'customers')) return true;
  if (user.role === 'order_fulfillment' && (permission === 'ecommerce' || permission === 'napkins')) return true;
  if (user.role === 'marketing_staff' && (permission === 'slideshow' || permission === 'notifications' || permission === 'subscribers')) return true;

  return user.permissions?.includes(permission) || false;
};
