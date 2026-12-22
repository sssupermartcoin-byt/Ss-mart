import {
  StaffSalaryPayment,
  StaffSalaryAdvance,
  StaffAttendanceRecord,
  AdminUser
} from '../types';
import { getStaffAccountSummary } from './staffTaskEngine';
import { getAdminUsers } from './adminUsers';

const STAFF_SALARY_PAYMENTS_KEY = 'ss_staff_salary_payments_v1';
const STAFF_SALARY_ADVANCES_KEY = 'ss_staff_salary_advances_v1';
const STAFF_ATTENDANCE_KEY = 'ss_staff_attendance_v1';

// Seed demo salary payments
const SEED_SALARY_PAYMENTS: StaffSalaryPayment[] = [
  {
    id: 'pay-202608-karthik',
    staffId: 'usr-demo-billing',
    staffUsername: 'karthik_pos',
    staffName: 'Karthik Raja',
    monthYear: '2026-08',
    baseSalary: 14000,
    taskEarnings: 650,
    milestoneBonus: 250,
    otherIncentives: 500,
    advanceDeductions: 1000,
    netPaid: 14400,
    paymentMode: 'gpay_upi',
    transactionRef: 'UPI-HDFC-9842012345-0826',
    paidAt: '2026-09-01T10:30:00.000Z',
    paidBy: 'admin',
    notes: 'August 2026 complete monthly salary + product upload incentives'
  },
  {
    id: 'pay-202608-meena',
    staffId: 'usr-demo-mgr',
    staffUsername: 'meena_manager',
    staffName: 'Meenakshi Sundaram',
    monthYear: '2026-08',
    baseSalary: 22000,
    taskEarnings: 300,
    milestoneBonus: 100,
    otherIncentives: 1000,
    advanceDeductions: 0,
    netPaid: 23400,
    paymentMode: 'bank_transfer',
    transactionRef: 'NEFT-SBI-20260901-9921',
    paidAt: '2026-09-01T11:00:00.000Z',
    paidBy: 'admin',
    notes: 'Store manager August salary with festive festival allowance'
  }
];

// Seed demo advances
const SEED_SALARY_ADVANCES: StaffSalaryAdvance[] = [
  {
    id: 'adv-demo-1',
    staffId: 'usr-demo-billing',
    staffUsername: 'karthik_pos',
    staffName: 'Karthik Raja',
    amount: 1500,
    reason: 'Family medical expense advance (மருத்துவ செலவு முன்பணம்)',
    date: '2026-09-12T14:20:00.000Z',
    status: 'pending',
    approvedBy: 'admin'
  }
];

// ==================== SALARY PAYMENTS ====================

export function getStaffSalaryPayments(): StaffSalaryPayment[] {
  if (typeof window === 'undefined') return SEED_SALARY_PAYMENTS;
  try {
    const raw = localStorage.getItem(STAFF_SALARY_PAYMENTS_KEY);
    if (!raw) {
      localStorage.setItem(STAFF_SALARY_PAYMENTS_KEY, JSON.stringify(SEED_SALARY_PAYMENTS));
      return SEED_SALARY_PAYMENTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_SALARY_PAYMENTS;
  } catch (err) {
    console.error('Failed to load salary payments:', err);
    return SEED_SALARY_PAYMENTS;
  }
}

export function saveStaffSalaryPayments(payments: StaffSalaryPayment[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STAFF_SALARY_PAYMENTS_KEY, JSON.stringify(payments));
    window.dispatchEvent(new CustomEvent('ss_staff_salary_paid', { detail: payments }));
  } catch (err) {
    console.error('Failed to save salary payments:', err);
  }
}

export function recordStaffSalaryPayment(
  data: Omit<StaffSalaryPayment, 'id' | 'paidAt'>
): { success: boolean; payment?: StaffSalaryPayment; error?: string } {
  const payments = getStaffSalaryPayments();
  const id = `pay-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const payment: StaffSalaryPayment = {
    ...data,
    id,
    paidAt: new Date().toISOString()
  };

  payments.unshift(payment);
  saveStaffSalaryPayments(payments);

  // If advance deductions were made, mark matching pending advances as deducted
  if (data.advanceDeductions > 0) {
    const advances = getStaffAdvances();
    let remainingToDeduct = data.advanceDeductions;
    const updatedAdvances = advances.map((adv) => {
      if (adv.staffId === data.staffId && adv.status === 'pending' && remainingToDeduct > 0) {
        remainingToDeduct -= adv.amount;
        return { ...adv, status: 'deducted' as const, deductedInMonth: data.monthYear };
      }
      return adv;
    });
    saveStaffAdvances(updatedAdvances);
  }

  return { success: true, payment };
}

// ==================== SALARY ADVANCES ====================

export function getStaffAdvances(): StaffSalaryAdvance[] {
  if (typeof window === 'undefined') return SEED_SALARY_ADVANCES;
  try {
    const raw = localStorage.getItem(STAFF_SALARY_ADVANCES_KEY);
    if (!raw) {
      localStorage.setItem(STAFF_SALARY_ADVANCES_KEY, JSON.stringify(SEED_SALARY_ADVANCES));
      return SEED_SALARY_ADVANCES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_SALARY_ADVANCES;
  } catch (err) {
    console.error('Failed to load staff advances:', err);
    return SEED_SALARY_ADVANCES;
  }
}

export function saveStaffAdvances(advances: StaffSalaryAdvance[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STAFF_SALARY_ADVANCES_KEY, JSON.stringify(advances));
    window.dispatchEvent(new CustomEvent('ss_staff_advance_changed', { detail: advances }));
  } catch (err) {
    console.error('Failed to save staff advances:', err);
  }
}

export function recordStaffAdvance(
  data: Omit<StaffSalaryAdvance, 'id' | 'date' | 'status'>
): { success: boolean; advance?: StaffSalaryAdvance; error?: string } {
  if (!data.amount || data.amount <= 0) {
    return { success: false, error: 'Valid advance amount is required.' };
  }
  const advances = getStaffAdvances();
  const id = `adv-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const advance: StaffSalaryAdvance = {
    ...data,
    id,
    date: new Date().toISOString(),
    status: 'pending'
  };

  advances.unshift(advance);
  saveStaffAdvances(advances);
  return { success: true, advance };
}

export function deleteStaffAdvance(id: string): boolean {
  const advances = getStaffAdvances();
  const filtered = advances.filter((a) => a.id !== id);
  saveStaffAdvances(filtered);
  return true;
}

// ==================== ATTENDANCE TRACKER ====================

export function getStaffAttendance(): StaffAttendanceRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STAFF_ATTENDANCE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

export function saveStaffAttendance(records: StaffAttendanceRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STAFF_ATTENDANCE_KEY, JSON.stringify(records));
    window.dispatchEvent(new CustomEvent('ss_staff_attendance_changed', { detail: records }));
  } catch (err) {
    console.error('Failed to save staff attendance:', err);
  }
}

export function markStaffAttendance(
  staffId: string,
  staffName: string,
  status: 'present' | 'absent' | 'half_day' | 'leave',
  shift: string,
  dateStr?: string,
  notes?: string
): StaffAttendanceRecord {
  const records = getStaffAttendance();
  const todayKey = dateStr || new Date().toISOString().slice(0, 10);
  const nowTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  // Update existing record for the same staff & date or add new
  const existingIdx = records.findIndex((r) => r.staffId === staffId && r.date === todayKey);
  const record: StaffAttendanceRecord = {
    id: existingIdx !== -1 ? records[existingIdx].id : `att-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    staffId,
    staffName,
    date: todayKey,
    status,
    shift,
    checkInTime: nowTime,
    notes
  };

  if (existingIdx !== -1) {
    records[existingIdx] = record;
  } else {
    records.unshift(record);
  }

  saveStaffAttendance(records);
  return record;
}

// ==================== SALARY COMPUTATION & SUMMARY ====================

export interface StaffSalaryOverview {
  user: AdminUser;
  baseSalary: number;
  salaryType: 'monthly' | 'daily';
  department: string;
  shift: string;
  taskEarnings: number;
  milestoneBonus: number;
  totalTaskIncome: number;
  pendingAdvances: number;
  netPayableEstimate: number;
  lastPayment?: StaffSalaryPayment;
}

export function getStaffSalaryOverview(user: AdminUser): StaffSalaryOverview {
  const summary = getStaffAccountSummary(user.id, user.username, user.fullName);
  const payments = getStaffSalaryPayments().filter((p) => p.staffId === user.id);
  const advances = getStaffAdvances().filter((a) => a.staffId === user.id && a.status === 'pending');

  const baseSalary = user.baseSalary || (user.role === 'store_manager' ? 22000 : user.role === 'billing_staff' ? 14000 : 12000);
  const taskEarnings = summary.totalApproved * 2;
  const milestoneBonus = summary.totalApprovedEarnings - taskEarnings;
  const totalTaskIncome = summary.totalApprovedEarnings;
  const pendingAdvances = advances.reduce((sum, a) => sum + (a.amount || 0), 0);

  const netPayableEstimate = Math.max(0, baseSalary + totalTaskIncome - pendingAdvances);

  return {
    user,
    baseSalary,
    salaryType: user.salaryType || 'monthly',
    department: user.department || (user.role === 'billing_staff' ? 'Billing Counter' : user.role === 'store_manager' ? 'Supervisory / Management' : 'Store Floor'),
    shift: user.shift || 'General Shift (9 AM - 9 PM)',
    taskEarnings,
    milestoneBonus,
    totalTaskIncome,
    pendingAdvances,
    netPayableEstimate,
    lastPayment: payments[0] || undefined
  };
}

// ==================== CSV EXPORT FOR SALARY PAYMENTS ====================

export function exportSalaryPaymentsToCSV(payments: StaffSalaryPayment[]): void {
  if (payments.length === 0) return;
  const headers = [
    'Payment ID',
    'Staff Name',
    'Username',
    'Month / Period',
    'Base Salary (₹)',
    'Task Uploads (₹2)',
    'Daily 50 Bonus (₹50)',
    'Other Incentives (₹)',
    'Advance Deductions (₹)',
    'Net Paid (₹)',
    'Payment Mode',
    'Reference #',
    'Disbursed Date',
    'Disbursed By'
  ];

  const rows = payments.map((p) => [
    `"${p.id}"`,
    `"${p.staffName.replace(/"/g, '""')}"`,
    `"${p.staffUsername}"`,
    `"${p.monthYear}"`,
    p.baseSalary,
    p.taskEarnings,
    p.milestoneBonus,
    p.otherIncentives,
    p.advanceDeductions,
    p.netPaid,
    p.paymentMode,
    `"${p.transactionRef || '-'}"`,
    `"${new Date(p.paidAt).toLocaleDateString('en-IN')}"`,
    `"${p.paidBy}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `SS_Super_Market_Salary_Ledger_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
