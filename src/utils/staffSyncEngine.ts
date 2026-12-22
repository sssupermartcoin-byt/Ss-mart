import {
  collection,
  doc,
  setDoc,
  getDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { AdminUser, AdminUserRole, AdminModulePermission } from '../types';
import {
  getAdminUsers,
  saveAdminUsers,
  MASTER_SUPER_ADMIN,
  ADMIN_ROLES,
  setCurrentAdminUser,
  StaffRegistrationInput
} from './adminUsers';
import { sendPushNotification } from './prizeEngine';
import { soundEffects } from './audioEffects';

const STAFF_COLLECTION = 'staff_users';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Initializes a real-time sync for the staff approval queue.
 * Combines Firestore onSnapshot live stream with rapid background server polling
 * so that any registration on any device instantly appears in the admin approval list.
 */
export function initStaffRealtimeSync(
  onUpdate?: (staffList: AdminUser[]) => void
): () => void {
  let isCancelled = false;
  const knownStaffIds = new Set(getAdminUsers().map((u) => u.id));

  const mergeAndEmit = (incomingStaff: AdminUser[]) => {
    if (isCancelled) return;
    const localUsers = getAdminUsers();
    const mergedMap = new Map<string, AdminUser>();

    // 1. First populate with current local users
    for (const u of localUsers) {
      if (u && u.id) {
        mergedMap.set(u.id, u);
      }
    }

    // Ensure master admin is always present
    const master = localUsers.find((u) => u.username.toLowerCase() === 'admin') || MASTER_SUPER_ADMIN;
    mergedMap.set(master.id, master);

    // Merge incoming staff records & detect brand new pending approvals in real-time
    let hasNewPendingApproval = false;
    let newlyRegisteredStaff: AdminUser | null = null;

    for (const staff of incomingStaff) {
      if (staff && staff.id) {
        const existing = mergedMap.get(staff.id);
        let staffStatus = staff.status || 'pending_approval';

        // CRITICAL: If account was already approved active, keep it active until admin explicitly sets inactive!
        if (existing && existing.status === 'active' && staff.status !== 'inactive') {
          staffStatus = 'active';
        }

        mergedMap.set(staff.id, {
          ...(existing || {}),
          ...staff,
          status: staffStatus
        });

        // If this staff member was not previously in our known set and is pending approval
        if (!knownStaffIds.has(staff.id)) {
          knownStaffIds.add(staff.id);
          if (staffStatus === 'pending_approval') {
            hasNewPendingApproval = true;
            newlyRegisteredStaff = staff;
          }
        }
      }
    }

    const mergedList = Array.from(mergedMap.values());

    // Check if anything actually changed before re-saving and triggering UI re-renders
    const currentSig = localUsers.map((u) => `${u.id}:${u.status}:${u.role}:${u.password}`).join('|');
    const newSig = mergedList.map((u) => `${u.id}:${u.status}:${u.role}:${u.password}`).join('|');
    if (currentSig === newSig && !hasNewPendingApproval) {
      return; // Data has not changed, prevent endless background re-render cycles
    }

    saveAdminUsers(mergedList);

    // If a new staff registered in real time on any device, fire an instant push notification & chime to admin!
    if (hasNewPendingApproval && newlyRegisteredStaff) {
      try {
        soundEffects.playNotificationChime();
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate([200, 100, 200]);
        }
      } catch {}

      sendPushNotification({
        title: '⏳ புதிய பணியாளர் பதிவு! (New Staff Registered)',
        message: `பணியாளர்: ${newlyRegisteredStaff.fullName} (போன்: ${newlyRegisteredStaff.phone || newlyRegisteredStaff.username}) பதிவு செய்துள்ளார். அட்மின் அனுமதி வழங்கவும்!`,
        type: 'staff_approval',
        actionType: 'admin_panel',
        actionUrl: '/?tab=admin&subtab=approvals'
      });
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ss_staff_users_synced', { detail: mergedList }));
    }

    if (onUpdate) {
      onUpdate(mergedList);
    }
  };

  // 1. Live Firestore Snapshot listener
  let unsubscribeFirestore = () => {};
  try {
    const staffCol = collection(db, STAFF_COLLECTION);
    unsubscribeFirestore = onSnapshot(
      staffCol,
      (snapshot) => {
        const cloudStaff: AdminUser[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as AdminUser;
          if (data && data.id) {
            cloudStaff.push({
              ...data,
              id: data.id || docSnap.id,
              status: data.status || 'pending_approval',
            });
          }
        });
        mergeAndEmit(cloudStaff);
      },
      (error) => {
        console.warn('Firestore onSnapshot notice:', error);
      }
    );
  } catch (err) {
    console.warn('Firestore real-time sync setup notice:', err);
  }

  // 2. Server polling fallback every 3.5s for instant multi-device reliability
  const pollServer = async () => {
    if (isCancelled) return;
    try {
      const res = await fetch('/api/staff/all');
      if (res.ok) {
        const serverStaff = await res.json();
        if (Array.isArray(serverStaff) && serverStaff.length > 0) {
          mergeAndEmit(serverStaff);
        }
      }
    } catch {}
  };

  // Immediate poll once
  pollServer();
  const pollInterval = setInterval(pollServer, 3500);

  return () => {
    isCancelled = true;
    clearInterval(pollInterval);
    try {
      unsubscribeFirestore();
    } catch {}
  };
}

/**
 * Registers a new staff member and immediately writes to Firestore so that
 * they show up in real-time in the admin panel approval queue on all devices.
 */
export async function registerStaffCloud(
  input: StaffRegistrationInput
): Promise<{ success: boolean; user?: AdminUser; error?: string }> {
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
    return { success: false, error: 'கடவுச்சொல் குறைந்தது 4 எழுத்துக்கள் இருக்க வேண்டும் (Password min 4 chars).' };
  }

  // Check duplicate phone in local storage and cloud
  const localUsers = getAdminUsers();
  const existingLocal = localUsers.find((u) => {
    const p = (u.phone || '').replace(/[^0-9]/g, '');
    return (p && p === cleanPhone) || u.username.toLowerCase() === cleanPhone.toLowerCase();
  });

  if (existingLocal) {
    if (existingLocal.status === 'active') {
      return {
        success: true,
        user: existingLocal
      };
    }
    if (existingLocal.status === 'pending_approval') {
      return {
        success: false,
        user: existingLocal,
        error: 'இந்த மொபைல் எண் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது. அட்மின் அனுமதிக்காக காத்திருக்கிறது (Already registered. Pending Admin approval).'
      };
    }
    return {
      success: false,
      user: existingLocal,
      error: 'இந்த மொபைல் எண் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது (Phone already registered).'
    };
  }

  const staffId = `staff-${cleanPhone}-${Date.now().toString().slice(-4)}`;
  const newUser: AdminUser = {
    id: staffId,
    username: cleanPhone, // Phone is primary User ID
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

  // 1. Save to local storage for instant optimistic rendering
  const updatedLocal = [...localUsers, newUser];
  saveAdminUsers(updatedLocal);

  // 2. Save directly to Firestore for real-time sync across all devices
  try {
    const docRef = doc(db, STAFF_COLLECTION, newUser.id);
    await setDoc(docRef, newUser);
  } catch (error) {
    console.error('Failed to write staff to Firestore:', error);
    // Non-fatal if offline, will sync later
  }

  // 3. Sync to server backend for persistent multi-device storage
  try {
    const srvRes = await fetch('/api/staff/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUser)
    });
    if (srvRes.ok) {
      console.log('Staff registered to server store successfully');
    }
  } catch (err) {
    console.warn('Could not sync to backend /api/staff/register immediately:', err);
  }

  // 4. Dispatch events & real-time push notification for admin approval
  sendPushNotification({
    title: '⏳ புதிய பணியாளர் பதிவு! (New Staff Approval Request)',
    message: `பணியாளர்: ${newUser.fullName} (${newUser.phone || newUser.username}) பதிவு செய்துள்ளார். நிர்வாகி ஒப்புதல் தேவை!`,
    type: 'staff_approval',
    actionType: 'admin_panel',
    actionUrl: '/?tab=admin&subtab=approvals'
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ss_staff_registered', { detail: newUser }));
  }

  return { success: true, user: newUser };
}

/**
 * Approves a pending staff user in Firestore and local cache.
 */
export async function approveStaffCloud(
  id: string,
  adminUsername: string = 'admin',
  customRole?: AdminUserRole,
  customPermissions?: AdminModulePermission[]
): Promise<{ success: boolean; user?: AdminUser; error?: string }> {
  const users = getAdminUsers();
  let idx = users.findIndex((u) => u.id === id);
  if (idx === -1) {
    const cleanIdDigits = id.replace(/[^0-9]/g, '');
    idx = users.findIndex((u) => {
      const p = (u.phone || '').replace(/[^0-9]/g, '');
      const un = (u.username || '').toLowerCase();
      return un === id.toLowerCase() || (cleanIdDigits.length >= 7 && p.endsWith(cleanIdDigits.slice(-10)));
    });
  }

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

  // Update local storage
  users[idx] = updated;
  saveAdminUsers(users);

  // Update Firestore for real-time propagation to all devices
  try {
    const docRef = doc(db, STAFF_COLLECTION, updated.id);
    await updateDoc(docRef, {
      role: updated.role,
      permissions: updated.permissions,
      status: 'active',
      approvedAt: updated.approvedAt,
      approvedBy: updated.approvedBy
    });
  } catch (err) {
    console.error('Failed to update approval in Firestore:', err);
    try {
      await setDoc(doc(db, STAFF_COLLECTION, updated.id), updated, { merge: true });
    } catch {}
  }

  // Update server API with complete staffUser payload
  try {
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
  } catch {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ss_staff_approved', { detail: updated }));
  }

  return { success: true, user: updated };
}

/**
 * Rejects or removes a staff member across devices.
 */
export async function rejectStaffCloud(id: string): Promise<{ success: boolean; error?: string }> {
  const users = getAdminUsers();
  const target = users.find((u) => u.id === id);
  if (!target) {
    return { success: false, error: 'Staff record not found.' };
  }
  if (target.isSuperAdmin) {
    return { success: false, error: 'Cannot reject Master Super Admin.' };
  }

  // Remove locally
  const filtered = users.filter((u) => u.id !== id);
  saveAdminUsers(filtered);

  // Remove from Firestore
  try {
    const docRef = doc(db, STAFF_COLLECTION, id);
    await deleteDoc(docRef);
  } catch (err) {
    console.error('Failed to delete staff from Firestore:', err);
  }

  // Remove on server API
  try {
    fetch('/api/staff/reject', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    }).catch(() => {});
  } catch {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ss_staff_rejected', { detail: { id } }));
  }

  return { success: true };
}

/**
 * Authenticates a staff user across ANY device using Firestore cloud documents
 * and local cache.
 */
const MASTER_ADMIN_PASSWORD_SHA256 = '58276430ec313704d5acd39baf52690b65d4651f8a42a6102469052962732d24';

async function verifyMasterAdminHashClientFallback(input: string): Promise<boolean> {
  try {
    if (typeof window === 'undefined' || !window.crypto?.subtle) return false;
    const data = new TextEncoder().encode(input);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashHex = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return hashHex === MASTER_ADMIN_PASSWORD_SHA256;
  } catch {
    return false;
  }
}

export async function authenticateStaffCloud(
  userIdOrPhone: string,
  passwordInput: string
): Promise<{
  success: boolean;
  user?: AdminUser;
  error?: string;
  isPendingApproval?: boolean;
}> {
  const cleanInput = (userIdOrPhone || '').trim();
  const cleanPhone = cleanInput.replace(/[^0-9]/g, '');
  const cleanPass = (passwordInput || '').trim();

  if (!cleanPass) {
    return { success: false, error: 'கடவுச்சொல்லை உள்ளிடவும் (Please enter password).' };
  }

  // 1. Direct Cross-Device Backend Check first (verifies Admin Password & Staff securely on server)
  try {
    const srvRes = await fetch('/api/staff/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userIdOrPhone: cleanInput, password: cleanPass })
    });
    const srvData = await srvRes.json();
    if (srvData.success && srvData.user) {
      const u = srvData.user as AdminUser;
      const all = getAdminUsers();
      const merged = new Map<string, AdminUser>();
      all.forEach((x) => merged.set(x.id, x));
      merged.set(u.id, u);
      saveAdminUsers(Array.from(merged.values()));
      setCurrentAdminUser(u);
      return { success: true, user: u };
    }
    if (srvData.isPendingApproval) {
      return {
        success: false,
        isPendingApproval: true,
        user: srvData.user,
        error: srvData.error || 'Account Pending Admin Approval (அட்மின் அனுமதிக்காக காத்திருக்கிறது)'
      };
    }
    if (srvData.wrongPassword) {
      return {
        success: false,
        error: 'தவறான கடவுச்சொல் (Incorrect password). தயவுசெய்து மீண்டும் முயற்சிக்கவும் அல்லது அட்மினை அழைக்கவும்.'
      };
    }
  } catch (backendErr) {
    console.warn('Backend login request error, proceeding to cloud check:', backendErr);
  }

  // 3. Fetch all staff records from Firestore or local cache
  let allUsers: AdminUser[] = getAdminUsers();

  try {
    const snapshot = await getDocs(collection(db, STAFF_COLLECTION));
    if (!snapshot.empty) {
      const cloudList: AdminUser[] = [];
      snapshot.forEach((snap) => {
        const d = snap.data() as AdminUser;
        if (d && d.id) cloudList.push(d);
      });

      // Update local storage with cloud data
      const master = allUsers.find((u) => u.isSuperAdmin) || MASTER_SUPER_ADMIN;
      const mergedMap = new Map<string, AdminUser>();
      mergedMap.set(master.id, master);
      for (const u of cloudList) mergedMap.set(u.id, u);
      allUsers = Array.from(mergedMap.values());
      saveAdminUsers(allUsers);
    }
  } catch (err) {
    console.warn('Could not query Firestore for staff login, using cached users:', err);
  }

  // 3. Find matching staff user by username, phone (last 10 digits), full name, or ID
  const cleanPhone10 = cleanPhone.length >= 7 ? cleanPhone.slice(-10) : '';
  const cleanInputLower = cleanInput.toLowerCase();

  const matched = allUsers.find((u) => {
    const uPhoneDigits = (u.phone || '').replace(/[^0-9]/g, '').slice(-10);
    const uName = (u.username || '').trim().toLowerCase();
    const uNameDigits = uName.replace(/[^0-9]/g, '').slice(-10);
    const uId = (u.id || '').toLowerCase();
    const uFullName = (u.fullName || '').trim().toLowerCase();

    // 1. Username or ID exact match
    if (uName === cleanInputLower || uId === cleanInputLower) return true;
    // 2. Phone match by last 10 digits
    if (cleanPhone10.length >= 7 && (uPhoneDigits === cleanPhone10 || uNameDigits === cleanPhone10)) return true;
    // 3. Full name match or starts with
    if (uFullName === cleanInputLower || (cleanInputLower.length >= 3 && uFullName.startsWith(cleanInputLower))) return true;

    return false;
  });

  const isMasterFallbackValid = await verifyMasterAdminHashClientFallback(cleanPass);

  // Offline master fallback only if server could not respond
  if (cleanInputLower === 'admin' || cleanInputLower === '' || cleanPhone10 === '7299399199') {
    if (isMasterFallbackValid) {
      setCurrentAdminUser(MASTER_SUPER_ADMIN);
      return { success: true, user: MASTER_SUPER_ADMIN };
    }
    return {
      success: false,
      error: 'தவறான நிர்வாகி கடவுச்சொல் (Incorrect admin password). தயவுசெய்து மீண்டும் முயற்சிக்கவும்.'
    };
  }

  if (!matched) {
    return {
      success: false,
      error: `பணியாளர் கணக்கு காணப்படவில்லை (No staff account found for "${cleanInput}"). தயவுசெய்து உங்கள் User ID / Mobile எண்ணை சரிபார்க்கவும் அல்லது புதிய பணியாளராக பதிவு செய்யவும்.`
    };
  }

  // 4. Verify password (or Master Admin hash fallback)
  const passwordMatch =
    matched.isSuperAdmin || matched.role === 'super_admin'
      ? isMasterFallbackValid
      : matched.password.trim() === cleanPass || isMasterFallbackValid;
  if (!passwordMatch) {
    return {
      success: false,
      error: 'தவறான கடவுச்சொல் (Incorrect password). தயவுசெய்து மீண்டும் முயற்சிக்கவும் அல்லது அட்மினை அழைக்கவும்.'
    };
  }

  // 5. Check Approval Status
  if (matched.status === 'pending_approval') {
    return {
      success: false,
      isPendingApproval: true,
      user: matched,
      error: 'உங்கள் கணக்கு அட்மின் அனுமதிக்காக காத்திருக்கிறது (Account Pending Admin Approval). அட்மின் ஒப்புதல் அளித்ததும் அனைத்து சாதனங்களிலும் உள்நுழையலாம்.'
    };
  }

  if (matched.status === 'inactive') {
    return {
      success: false,
      error: 'இந்த பணியாளர் கணக்கு முடக்கப்பட்டுள்ளது (Account Inactive). அட்மினை தொடர்பு கொள்ளவும்.'
    };
  }

  // 6. Login Successful!
  const freshUser: AdminUser = {
    ...matched,
    lastLoginAt: new Date().toISOString()
  };

  setCurrentAdminUser(freshUser);

  // Update lastLoginAt in Firestore asynchronously
  try {
    updateDoc(doc(db, STAFF_COLLECTION, matched.id), {
      lastLoginAt: freshUser.lastLoginAt
    }).catch(() => {});
  } catch {}

  return { success: true, user: freshUser };
}

/**
 * Generates a clean, professional WhatsApp message containing Staff Login Credentials.
 */
export function formatStaffWhatsAppMessage(
  user: AdminUser,
  portalUrl?: string
): string {
  const origin = portalUrl || (typeof window !== 'undefined' ? window.location.origin : 'https://sssupermarket.in');
  const roleName = ADMIN_ROLES.find((r) => r.role === user.role)?.name || user.role;
  const statusLabel =
    user.status === 'active'
      ? '✅ அட்மினால் அங்கீகரிக்கப்பட்டது (Active & Approved)'
      : '⏳ அட்மின் அனுமதிக்காக காத்திருக்கிறது (Pending Admin Approval)';

  return `🏪 *SS SUPER MARKET - பணியாளர் உள்நுழைவு விவரங்கள்*
------------------------------------------------
👤 *பணியாளர் பெயர் (Staff Name):* ${user.fullName}
🔑 *பயனர் ஐடி (User ID / Phone):* ${user.phone || user.username}
🔒 *கடவுச்சொல் (Password):* ${user.password}
💼 *பதவி (Assigned Role):* ${roleName}
📌 *கணக்கு நிலை (Status):* ${statusLabel}
🌐 *லாகின் போர்ட்டல் (Login Portal):* ${origin}
------------------------------------------------
வணக்கம் ${user.fullName}! SS Super Market ஊழியர் அமைப்பில் நுழைய மேலே உள்ள User ID & Password-ஐ பயன்படுத்தவும். அனைத்து சாதனங்களிலும் (Any Device) இந்த விவரங்கள் செயல்படும்!`;
}

/**
 * Opens WhatsApp with prefilled staff login credentials.
 * If targetPhone is provided, opens direct chat (wa.me/91...), else opens WhatsApp share selector.
 */
export function openStaffWhatsAppShare(user: AdminUser, targetPhone?: string): void {
  const text = formatStaffWhatsAppMessage(user);
  const cleanPhone = (targetPhone || user.phone || '').replace(/[^0-9]/g, '');

  let url: string;
  if (cleanPhone && cleanPhone.length >= 10) {
    const fullPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    url = `https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`;
  } else {
    url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  if (typeof window !== 'undefined') {
    window.open(url, '_blank');
  }
}

/**
 * Copies formatted staff credentials to the system clipboard.
 */
export async function copyStaffCredentialsToClipboard(user: AdminUser): Promise<boolean> {
  const text = formatStaffWhatsAppMessage(user);
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    console.error('Failed to copy credentials:', err);
  }
  return false;
}
