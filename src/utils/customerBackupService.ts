import { jsPDF } from 'jspdf';
import { BackedUpContact, CustomerAccount, CustomerBackupData, CustomerSpecialCoupon } from '../types';
import { getCustomerAccounts, saveCustomerAccount, getCurrentCustomer, setCurrentCustomer } from './prizeEngine';

// ==================== LIVE HEARTBEAT & ONLINE STATUS ====================

let heartbeatInterval: any = null;

export function startCustomerHeartbeat(phone: string, name?: string) {
  if (!phone) return;
  const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
  if (!cleanPhone) return;

  // Send immediate ping
  pingCustomerHeartbeat(cleanPhone, name);

  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
  }

  heartbeatInterval = setInterval(() => {
    pingCustomerHeartbeat(cleanPhone, name);
  }, 25000); // Every 25 seconds
}

export function stopCustomerHeartbeat() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }
}

export async function pingCustomerHeartbeat(phone: string, name?: string): Promise<boolean> {
  try {
    const res = await fetch('/api/customer/ping-active', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, name })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchUserOnlineStatus(phone: string): Promise<{
  isOnline: boolean;
  lastActiveAt: number | null;
  lastSeenText: string;
}> {
  try {
    const clean = phone.replace(/[^0-9]/g, '').slice(-10);
    const res = await fetch(`/api/customer/online-status?phone=${clean}`);
    if (res.ok) {
      const data = await res.json();
      return {
        isOnline: Boolean(data.isOnline),
        lastActiveAt: data.lastActiveAt || null,
        lastSeenText: data.lastSeenText || 'Not active recently'
      };
    }
  } catch {
    // Offline fallback
  }

  return {
    isOnline: false,
    lastActiveAt: null,
    lastSeenText: 'Not active recently'
  };
}

export async function fetchAllOnlineUsers(): Promise<{
  onlineCount: number;
  onlineUsers: Array<{ phone: string; name?: string; lastActiveAt: number }>;
}> {
  try {
    const res = await fetch('/api/customer/online-status');
    if (res.ok) {
      const data = await res.json();
      return {
        onlineCount: data.onlineCount || 0,
        onlineUsers: data.onlineUsers || []
      };
    }
  } catch {
    //
  }
  return { onlineCount: 0, onlineUsers: [] };
}

// ==================== CONTACTS BACKUP SERVICE ====================

export async function saveContactsBackup(
  phone: string,
  contacts: BackedUpContact[],
  customerName?: string
): Promise<{ success: boolean; totalContacts: number; backedUpAt: string; error?: string }> {
  const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
  if (!cleanPhone) {
    return { success: false, totalContacts: 0, backedUpAt: '', error: 'Valid phone number required' };
  }

  const timestamp = new Date().toISOString();
  const backupData: CustomerBackupData = {
    backedUpAt: timestamp,
    totalContacts: contacts.length,
    contacts
  };

  // 1. Save to local storage for immediate offline reliability
  try {
    const accounts = getCustomerAccounts();
    const existing = accounts.find((a) => a.whatsappNumber === cleanPhone);
    if (existing) {
      existing.contactsBackedUp = true;
      existing.contactsBackupData = backupData;
      saveCustomerAccount(existing);
    }
    const current = getCurrentCustomer();
    if (current && current.whatsappNumber === cleanPhone) {
      current.contactsBackedUp = true;
      current.contactsBackupData = backupData;
      setCurrentCustomer(current);
    }
  } catch (e) {
    console.warn('Could not save contacts backup to localStorage:', e);
  }

  // 2. Upload to server storage
  try {
    const res = await fetch('/api/customer/backup-contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: cleanPhone,
        customerName: customerName || 'Valued Customer',
        contacts
      })
    });

    if (res.ok) {
      const json = await res.json();
      return {
        success: true,
        totalContacts: contacts.length,
        backedUpAt: json.backedUpAt || timestamp
      };
    }
  } catch (err: any) {
    console.warn('Server contacts upload failed, but local copy is stored:', err);
  }

  return {
    success: true,
    totalContacts: contacts.length,
    backedUpAt: timestamp
  };
}

export async function fetchCustomerContactsRecord(phone: string): Promise<CustomerBackupData | null> {
  const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
  if (!cleanPhone) return null;

  // Try server first
  try {
    const res = await fetch(`/api/customer/backup-contacts/${cleanPhone}`);
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return {
          backedUpAt: json.data.backedUpAt,
          totalContacts: json.data.totalContacts,
          contacts: json.data.contacts || []
        };
      }
    }
  } catch {
    //
  }

  // Fallback to local storage
  const accounts = getCustomerAccounts();
  const found = accounts.find((a) => a.whatsappNumber === cleanPhone);
  if (found && found.contactsBackupData) {
    return found.contactsBackupData;
  }

  return null;
}

// ==================== CONTACTS PDF GENERATOR ====================

export function generateContactsPDF(
  customerName: string,
  phone: string,
  contacts: BackedUpContact[]
): void {
  try {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
    const displayName = customerName || 'Customer';
    const dateStr = new Date().toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Page Dimensions
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;
    const contentWidth = pageWidth - margin * 2;

    // Header Background Band
    doc.setFillColor(230, 0, 126); // #E6007E SS Super Market Pink
    doc.rect(0, 0, pageWidth, 28, 'F');

    // Title & Subtitle in Header
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('SS SUPER MARKET • CUSTOMER CONTACTS DIRECTORY', margin, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Official Cloud Contact Backup & VIP Customer Records', margin, 18);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(`Generated: ${dateStr}`, pageWidth - margin, 18, { align: 'right' });

    // Customer Info Card
    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.roundedRect(margin, 34, contentWidth, 24, 3, 3, 'FD');

    doc.setTextColor(15, 23, 42); // slate-900
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`Customer Name: ${displayName}`, margin + 6, 42);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105); // slate-600
    doc.text(`WhatsApp / Username: +91 ${cleanPhone}`, margin + 6, 48);
    doc.text(`Total Contacts Backed Up: ${contacts.length} Numbers`, margin + 6, 54);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(230, 0, 126);
    doc.text('STATUS: VERIFIED SECURE BACKUP', pageWidth - margin - 6, 42, { align: 'right' });

    // Table Header
    let startY = 66;
    const colSNo = margin;
    const colSNoWidth = 16;
    const colName = colSNo + colSNoWidth;
    const colNameWidth = 85;
    const colPhone = colName + colNameWidth;
    const colPhoneWidth = contentWidth - colSNoWidth - colNameWidth;

    const renderTableHeader = (y: number) => {
      doc.setFillColor(241, 245, 249); // slate-100
      doc.setDrawColor(203, 213, 225); // slate-300
      doc.rect(margin, y, contentWidth, 8, 'FD');

      doc.setTextColor(30, 41, 59); // slate-800
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);

      doc.text('#', colSNo + 4, y + 5.5);
      doc.text('CONTACT NAME (பெயர்)', colName + 4, y + 5.5);
      doc.text('PHONE / MOBILE (தொலைபேசி எண்)', colPhone + 4, y + 5.5);
    };

    renderTableHeader(startY);
    startY += 8;

    const rowHeight = 7.5;
    let pageNumber = 1;

    contacts.forEach((c, idx) => {
      // Check if page overflow
      if (startY + rowHeight > pageHeight - 16) {
        // Page footer
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(`Page ${pageNumber} • SS Super Market Admin Console`, pageWidth / 2, pageHeight - 8, {
          align: 'center'
        });

        doc.addPage();
        pageNumber++;

        // Mini Header on subsequent pages
        doc.setFillColor(230, 0, 126);
        doc.rect(0, 0, pageWidth, 12, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(`SS Super Market • Contacts for ${displayName} (+91 ${cleanPhone})`, margin, 8);

        startY = 20;
        renderTableHeader(startY);
        startY += 8;
      }

      // Alternating row background
      if (idx % 2 === 0) {
        doc.setFillColor(255, 255, 255);
      } else {
        doc.setFillColor(248, 250, 252);
      }
      doc.setDrawColor(226, 232, 240);
      doc.rect(margin, startY, contentWidth, rowHeight, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);

      // S.No
      doc.text(String(idx + 1), colSNo + 4, startY + 5);

      // Name (truncate if too long)
      const nameText = doc.splitTextToSize(c.name || 'Unnamed', colNameWidth - 8)[0];
      doc.text(nameText, colName + 4, startY + 5);

      // Phone
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      const telClean = (c.tel || '').replace(/\s+/g, ' ');
      doc.text(telClean || 'N/A', colPhone + 4, startY + 5);

      startY += rowHeight;
    });

    // Final Page Footer
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${pageNumber} of ${pageNumber} • Confidential SS Super Market Customer Records • Total ${contacts.length} Contacts`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );

    // Save PDF file
    const cleanFileName = `SS_SuperMarket_Contacts_${cleanPhone || 'Customer'}.pdf`;
    doc.save(cleanFileName);
  } catch (err) {
    console.error('Failed to generate PDF:', err);
    alert('Failed to generate PDF. Please try again.');
  }
}

// ==================== PARSE VCF / VCARD HELPER ====================

export function parseVCFText(vcfText: string): BackedUpContact[] {
  const lines = vcfText.split(/\r\n|\r|\n/);
  const contacts: BackedUpContact[] = [];
  let currentContact: Partial<BackedUpContact> | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.toUpperCase() === 'BEGIN:VCARD') {
      currentContact = {};
    } else if (line.toUpperCase() === 'END:VCARD') {
      if (currentContact && (currentContact.name || currentContact.tel)) {
        contacts.push({
          name: currentContact.name || 'Contact',
          tel: currentContact.tel || '',
          email: currentContact.email
        });
      }
      currentContact = null;
    } else if (currentContact) {
      if (line.toUpperCase().startsWith('FN:') || line.toUpperCase().startsWith('FN;')) {
        const parts = line.split(':');
        parts.shift();
        currentContact.name = parts.join(':').trim();
      } else if (line.toUpperCase().startsWith('N:') && !currentContact.name) {
        const parts = line.split(':');
        parts.shift();
        const nParts = parts.join(':').split(';');
        currentContact.name = nParts.filter(Boolean).reverse().join(' ').trim();
      } else if (line.toUpperCase().startsWith('TEL') && !currentContact.tel) {
        const parts = line.split(':');
        parts.shift();
        currentContact.tel = parts.join(':').replace(/[^0-9+]/g, '').trim();
      } else if (line.toUpperCase().startsWith('EMAIL')) {
        const parts = line.split(':');
        parts.shift();
        currentContact.email = parts.join(':').trim();
      }
    }
  }

  return contacts;
}

// ==================== SEND TARGETED PUSH NOTIFICATION ====================

export async function sendTargetedUserNotification(
  phone: string,
  title: string,
  message: string,
  actionUrl?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/customer/send-notification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, title, message, actionUrl })
    });
    const data = await res.json();
    return { success: Boolean(data.success), error: data.error };
  } catch (err: any) {
    return { success: false, error: err.message || 'Network error' };
  }
}

// ==================== SEND SPECIAL SCRATCH COUPON ====================

export async function sendSpecialScratchCoupon(
  phone: string,
  couponData: {
    title: string;
    description: string;
    prizeTier?: string;
    pointsReward?: number;
    expiryDays?: number;
    note?: string;
  }
): Promise<{ success: boolean; coupon?: CustomerSpecialCoupon; error?: string }> {
  const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
  try {
    // 1. Post to server
    const res = await fetch('/api/customer/send-coupon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: cleanPhone,
        couponTitle: couponData.title,
        description: couponData.description,
        prizeTier: couponData.prizeTier,
        pointsReward: couponData.pointsReward,
        expiryDays: couponData.expiryDays || 7,
        note: couponData.note
      })
    });

    const json = await res.json();
    if (json.success && json.coupon) {
      // 2. Also save to local customer account
      const accounts = getCustomerAccounts();
      const user = accounts.find((a) => a.whatsappNumber === cleanPhone);
      if (user) {
        user.specialCoupons = user.specialCoupons || [];
        user.specialCoupons.unshift(json.coupon);
        saveCustomerAccount(user);
      }
      return { success: true, coupon: json.coupon };
    }
    return { success: false, error: json.error || 'Failed to send coupon' };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}
