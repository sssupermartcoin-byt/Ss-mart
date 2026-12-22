import { ShopOrder, RedeemedBill, CustomerAccount, StaffAccountSummary } from '../types';
import { getStoredOrders } from './shopEngine';
import { getRedeemedBills, getCustomerAccounts } from './prizeEngine';
import { getAdminUsers } from './adminUsers';
import { getStaffAccountSummary } from './staffTaskEngine';

export interface WeeklyReportSummary {
  totalRevenue: number;
  totalOrders: number;
  deliveredOrders: number;
  pendingOrders: number;
  averageOrderValue: number;
  totalRedeemedBills: number;
  totalPrizeClaims: number;
  totalBillSalesAmount: number;
  totalCustomerAccounts: number;
  totalStaffMembers: number;
  totalStaffProductsUploaded: number;
  totalStaffApprovedEarnings: number;
  totalStaffBonusesAwarded: number;
}

export interface WeeklyReportData {
  id: string;
  weekKey: string;             // e.g. "2026-W39"
  weekNumber: number;
  year: number;
  startDate: string;           // e.g. "18 Sep 2026"
  endDate: string;             // e.g. "24 Sep 2026"
  label: string;
  tamilLabel: string;
  generatedAt: string;         // ISO timestamp
  lastAutoUpdatedAt: string;   // ISO timestamp
  nextScheduledUpdate: string; // ISO timestamp
  isCurrentWeek: boolean;
  summary: WeeklyReportSummary;
  orders: ShopOrder[];
  bills: RedeemedBill[];
  customers: CustomerAccount[];
  staffPayroll: StaffAccountSummary[];
}

const WEEKLY_REPORTS_STORAGE_KEY = 'ss_super_market_weekly_reports_v2';
const LAST_WEEKLY_CHECK_KEY = 'ss_super_market_last_weekly_check_v2';

/**
 * Returns ISO week key and formatted start/end dates
 */
export function getCurrentWeekMeta(): {
  weekKey: string;
  weekNumber: number;
  year: number;
  startDate: string;
  endDate: string;
  label: string;
  tamilLabel: string;
} {
  const now = new Date();
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNumber = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const year = d.getUTCFullYear();
  const weekKey = `${year}-W${weekNumber.toString().padStart(2, '0')}`;

  // Start of week (Monday) and End of week (Sunday)
  const monday = new Date(now);
  const currentDay = monday.getDay();
  const diffToMonday = monday.getDate() - currentDay + (currentDay === 0 ? -6 : 1);
  monday.setDate(diffToMonday);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
  const startDateStr = monday.toLocaleDateString('en-IN', options);
  const endDateStr = sunday.toLocaleDateString('en-IN', options);

  return {
    weekKey,
    weekNumber,
    year,
    startDate: startDateStr,
    endDate: endDateStr,
    label: `Week ${weekNumber} (${startDateStr} - ${endDateStr})`,
    tamilLabel: `வாரம் ${weekNumber} (${startDateStr} - ${endDateStr})`
  };
}

/**
 * Compiles a weekly report from all available datasets
 */
export function compileWeeklyReportData(isAutoUpdate: boolean = false): WeeklyReportData {
  const meta = getCurrentWeekMeta();
  const now = new Date();
  const nextUpdate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const allOrders = getStoredOrders();
  const allBills = getRedeemedBills();
  const allCustomers = getCustomerAccounts();
  const allStaffUsers = getAdminUsers().filter((u) => !u.isSuperAdmin && u.role !== 'super_admin');

  // Staff payroll compilation
  const staffPayroll: StaffAccountSummary[] = allStaffUsers.map((staff) =>
    getStaffAccountSummary(staff.id, staff.username, staff.fullName)
  );

  // Summary calculations
  const totalRevenue = allOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const deliveredOrders = allOrders.filter((o) => o.orderStatus === 'delivered').length;
  const pendingOrders = allOrders.filter((o) => o.orderStatus === 'pending' || o.orderStatus === 'processing').length;
  const averageOrderValue = allOrders.length > 0 ? Math.round(totalRevenue / allOrders.length) : 0;

  const totalBillSalesAmount = allBills.reduce((sum, b) => sum + (b.billAmount || 0), 0);
  const totalPrizeClaims = allBills.filter((b) => b.claimed || (b as any).isClaimed).length;

  const totalStaffProductsUploaded = staffPayroll.reduce((sum, s) => sum + (s.totalUploaded || 0), 0);
  const totalStaffApprovedEarnings = staffPayroll.reduce((sum, s) => sum + (s.totalApprovedEarnings || 0), 0);
  const totalStaffBonusesAwarded = staffPayroll.reduce((sum, s) => sum + (s.todayMilestoneBonus || 0), 0);

  const summary: WeeklyReportSummary = {
    totalRevenue,
    totalOrders: allOrders.length,
    deliveredOrders,
    pendingOrders,
    averageOrderValue,
    totalRedeemedBills: allBills.length,
    totalPrizeClaims,
    totalBillSalesAmount,
    totalCustomerAccounts: allCustomers.length,
    totalStaffMembers: allStaffUsers.length,
    totalStaffProductsUploaded,
    totalStaffApprovedEarnings,
    totalStaffBonusesAwarded
  };

  const report: WeeklyReportData = {
    id: `weekly-rep-${meta.weekKey}`,
    weekKey: meta.weekKey,
    weekNumber: meta.weekNumber,
    year: meta.year,
    startDate: meta.startDate,
    endDate: meta.endDate,
    label: meta.label,
    tamilLabel: meta.tamilLabel,
    generatedAt: now.toISOString(),
    lastAutoUpdatedAt: now.toISOString(),
    nextScheduledUpdate: nextUpdate.toISOString(),
    isCurrentWeek: true,
    summary,
    orders: allOrders,
    bills: allBills,
    customers: allCustomers,
    staffPayroll
  };

  return report;
}

/**
 * Checks and auto-updates the weekly report once every week
 */
export function checkAndAutoUpdateWeeklyReport(): {
  report: WeeklyReportData;
  didAutoUpdate: boolean;
} {
  if (typeof window === 'undefined') {
    const report = compileWeeklyReportData(false);
    return { report, didAutoUpdate: false };
  }

  const meta = getCurrentWeekMeta();
  const storedList = getStoredWeeklyReports();
  const existingIdx = storedList.findIndex((r) => r.weekKey === meta.weekKey);

  const lastCheckRaw = localStorage.getItem(LAST_WEEKLY_CHECK_KEY);
  const lastCheckTime = lastCheckRaw ? parseInt(lastCheckRaw, 10) : 0;
  const nowTime = Date.now();
  const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

  // If report doesn't exist for current week OR more than 7 days passed since last update
  let didAutoUpdate = false;
  let currentReport: WeeklyReportData;

  if (existingIdx === -1 || (nowTime - lastCheckTime >= ONE_WEEK_MS)) {
    currentReport = compileWeeklyReportData(true);
    didAutoUpdate = true;

    if (existingIdx > -1) {
      storedList[existingIdx] = currentReport;
    } else {
      storedList.unshift(currentReport);
    }

    try {
      localStorage.setItem(WEEKLY_REPORTS_STORAGE_KEY, JSON.stringify(storedList.slice(0, 12))); // Keep last 12 weeks
      localStorage.setItem(LAST_WEEKLY_CHECK_KEY, nowTime.toString());
      window.dispatchEvent(new CustomEvent('ss_weekly_report_updated', { detail: currentReport }));
    } catch (e) {
      console.error('Failed to save weekly report archive:', e);
    }
  } else {
    currentReport = storedList[existingIdx];
  }

  return { report: currentReport, didAutoUpdate };
}

/**
 * Force refresh the current week's report with live real-time transactions
 */
export function forceUpdateCurrentWeeklyReport(): WeeklyReportData {
  const meta = getCurrentWeekMeta();
  const freshReport = compileWeeklyReportData(true);
  const storedList = getStoredWeeklyReports();

  const existingIdx = storedList.findIndex((r) => r.weekKey === meta.weekKey);
  if (existingIdx > -1) {
    storedList[existingIdx] = freshReport;
  } else {
    storedList.unshift(freshReport);
  }

  try {
    localStorage.setItem(WEEKLY_REPORTS_STORAGE_KEY, JSON.stringify(storedList.slice(0, 12)));
    localStorage.setItem(LAST_WEEKLY_CHECK_KEY, Date.now().toString());
    window.dispatchEvent(new CustomEvent('ss_weekly_report_updated', { detail: freshReport }));
  } catch (e) {
    console.error('Failed to save forced weekly report:', e);
  }

  return freshReport;
}

/**
 * Retrieves archived weekly reports
 */
export function getStoredWeeklyReports(): WeeklyReportData[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(WEEKLY_REPORTS_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/**
 * Exports comprehensive multi-section Weekly Excel Report as UTF-8 CSV with Excel BOM
 */
export function downloadWeeklyExcelCSV(report?: WeeklyReportData): void {
  const r = report || checkAndAutoUpdateWeeklyReport().report;
  const nowStr = new Date(r.lastAutoUpdatedAt).toLocaleString('en-IN');

  const lines: string[] = [];

  // Title Block
  lines.push(`"=========================================================================================="`);
  lines.push(`"SS SUPER MARKET - OFFICIAL WEEKLY EXCEL MANAGEMENT REPORT (வாராந்திர அறிக்கை)"`);
  lines.push(`"Period: ${r.label} | Tamil: ${r.tamilLabel}"`);
  lines.push(`"Auto-Updated Weekly: ${nowStr} | Next Schedule: ${new Date(r.nextScheduledUpdate).toLocaleDateString('en-IN')}"`);
  lines.push(`"Website: https://sssmart.in | Helpline: +91 98421 00000 / +91 94432 24773"`);
  lines.push(`"=========================================================================================="`);
  lines.push(``);

  // Section 1: Executive KPI Summary
  lines.push(`"--- 1. WEEKLY EXECUTIVE SUMMARY (முக்கிய செயல்திறன் அளவீடுகள்) ---"`);
  lines.push(`"Metric","Value","Tamil Description"`);
  lines.push(`"Total E-Commerce Revenue (மொத்த விற்பனை)","Rs. ${r.summary.totalRevenue}","ஆன்லைன் ஆர்டர் மொத்த வருமானம்"`);
  lines.push(`"Total Orders Received (ஆர்டர்கள் எண்ணிக்கை)","${r.summary.totalOrders}","வாடிக்கையாளர் மொத்த ஆர்டர்கள்"`);
  lines.push(`"Successfully Delivered (டெலிவரி செய்யப்பட்டவை)","${r.summary.deliveredOrders}","நிறைவுற்ற ஆர்டர்கள்"`);
  lines.push(`"Pending / Processing Orders (செயல்பாட்டில் உள்ளவை)","${r.summary.pendingOrders}","டெலிவரிக்கு தயாராகும் ஆர்டர்கள்"`);
  lines.push(`"Average Order Value (சராசரி ஆர்டர் மதிப்பு)","Rs. ${r.summary.averageOrderValue}","ஒரு ஆர்டரின் சராசரி தொகை"`);
  lines.push(`"Total Scratch Prize Redemptions (பரிசு பில்கள்)","${r.summary.totalRedeemedBills}","ஸ்க்ராட்ச் & வின் பில்கள்"`);
  lines.push(`"Total Prizes Claimed (வழங்கப்பட்ட பரிசுகள்)","${r.summary.totalPrizeClaims}","வாடிக்கையாளரிடம் ஒப்படைக்கப்பட்டவை"`);
  lines.push(`"Total Bill Turnover (பில் தொகை விற்றுமுதல்)","Rs. ${r.summary.totalBillSalesAmount}","பரிசு பில் மொத்த வணிகம்"`);
  lines.push(`"Active Customer Accounts (வாடிக்கையாளர்கள்)","${r.summary.totalCustomerAccounts}","பதிவு செய்த மொத்த குடும்பங்கள்"`);
  lines.push(`"Authorized Staff & Cashiers (பணியாளர்கள்)","${r.summary.totalStaffMembers}","செயலில் உள்ள ஊழியர்கள்"`);
  lines.push(`"Staff Products Uploaded (பதிவேற்றிய பொருட்கள்)","${r.summary.totalStaffProductsUploaded}","பணியாளர்கள் உள்ளிட்ட பொருட்கள்"`);
  lines.push(`"Staff Upload Salary @ Rs.2/item (ஊதியம்)","Rs. ${r.summary.totalStaffApprovedEarnings}","பொருட்கள் பதிவேற்ற ஊதியம்"`);
  lines.push(`"Staff 50-Item Daily Bonus @ Rs.50 (போனஸ்)","Rs. ${r.summary.totalStaffBonusesAwarded}","தினசரி 50 பொருட்கள் இலக்கு போனஸ்"`);
  lines.push(``);

  // Section 2: Online Grocery Orders Details
  lines.push(`"--- 2. ONLINE GROCERY ORDERS BREAKDOWN (ஆன்லைன் மளிகை ஆர்டர்கள்) ---"`);
  lines.push(`"Order ID","Order Date","Customer Name","Phone Number","Items Summary","Total Amount (Rs.)","Payment Mode","Status","Address & Slot"`);
  if (r.orders.length === 0) {
    lines.push(`"No orders recorded for this period","","","","","","","",""`);
  } else {
    r.orders.forEach((o) => {
      const itemsText = o.items.map((it) => `${it.productName} (${it.variantLabel}) x${it.quantity}`).join('; ');
      const addr = o.address ? `${o.address.doorNo || ''} ${o.address.street || ''} ${o.address.area || ''}`.trim() : '';
      lines.push(
        `"${o.id}","${new Date(o.createdAt).toLocaleString('en-IN')}","${(o.customerName || 'Customer').replace(/"/g, '""')}","${o.customerPhone}","${itemsText.replace(/"/g, '""')}","${o.totalAmount}","${o.paymentMethod || 'COD'}","${o.orderStatus}","${addr.replace(/"/g, '""')} (${o.deliverySlot || 'Express'})"`
      );
    });
  }
  lines.push(``);

  // Section 3: Scratch & Win Prize Redemptions
  lines.push(`"--- 3. SCRATCH & WIN PRIZE REDEMPTIONS (பரிசு பில்கள் மற்றும் க்ளெய்ம்கள்) ---"`);
  lines.push(`"Bill Number","Customer Phone","Bill Amount (Rs.)","Prize Won","Prize Tier","Claim Status","Redeemed Date"`);
  if (r.bills.length === 0) {
    lines.push(`"No redeemed scratch bills recorded","","","","","",""`);
  } else {
    r.bills.forEach((b) => {
      const isClaimed = b.claimed || (b as any).isClaimed ? 'CLAIMED' : 'PENDING';
      const prizeTier = (b.prize as any)?.tier || (b.prize as any)?.category || 'Standard';
      lines.push(
        `"${b.billNumber}","${b.customerPhone}","${b.billAmount}","${(b.prize?.name || 'Surprise Gift').replace(/"/g, '""')}","${prizeTier}","${isClaimed}","${new Date(b.redeemedAt).toLocaleString('en-IN')}"`
      );
    });
  }
  lines.push(``);

  // Section 4: Staff Salary & Tasks Payroll Breakdown
  lines.push(`"--- 4. STAFF TASKS & SALARY PAYROLL (பணியாளர்கள் பணி மற்றும் ஊதியம்) ---"`);
  lines.push(`"Staff Name","User ID / Phone","Total Uploaded","Approved Items","Rejected","Salary @ Rs.2 (Rs.)","Daily Bonus Rs.50 (Rs.)","Total Salary Earned (Rs.)"`);
  if (r.staffPayroll.length === 0) {
    lines.push(`"No active staff submissions recorded","","","","","","",""`);
  } else {
    r.staffPayroll.forEach((s) => {
      lines.push(
        `"${s.staffName.replace(/"/g, '""')}","${s.staffUsername}","${s.totalUploaded}","${s.totalApproved}","${s.totalRejected}","Rs. ${s.totalApproved * 2}","Rs. ${s.todayMilestoneBonus}","Rs. ${s.totalApprovedEarnings}"`
      );
    });
  }
  lines.push(``);

  // Section 5: Customer Accounts & Loyalty Coin Balances
  lines.push(`"--- 5. CUSTOMER ACCOUNTS & WALLET BALANCES (வாடிக்கையாளர் கணக்குகள்) ---"`);
  lines.push(`"Customer Name","WhatsApp / Phone","Reward Points Balance","Registered Date","Address"`);
  if (r.customers.length === 0) {
    lines.push(`"No customer accounts recorded","","","",""`);
  } else {
    r.customers.forEach((c) => {
      const addr = `${c.address || ''} ${c.area || ''} ${c.city || ''}`.trim();
      lines.push(
        `"${(c.name || 'Member').replace(/"/g, '""')}","${c.whatsappNumber}","${c.points || 0} Pts","${c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : 'Active'}","${addr.replace(/"/g, '""')}"`
      );
    });
  }

  // Prepend UTF-8 BOM so Excel opens Tamil and numeric columns cleanly
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `SS_Super_Market_Weekly_Report_${r.weekKey}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Downloads as Excel-compatible .XLS Spreadsheet (HTML table with styling)
 */
export function downloadWeeklyExcelXLS(report?: WeeklyReportData): void {
  const r = report || checkAndAutoUpdateWeeklyReport().report;
  const nowStr = new Date(r.lastAutoUpdatedAt).toLocaleString('en-IN');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Weekly Report</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
      <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>
        body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 25px; }
        th { background-color: #0f172a; color: #ffffff; font-weight: bold; border: 1px solid #cbd5e1; padding: 8px 12px; }
        td { border: 1px solid #e2e8f0; padding: 6px 10px; }
        .title { font-size: 16pt; font-weight: bold; color: #E6007E; padding: 10px 0; }
        .section-header { background-color: #f1f5f9; font-weight: bold; font-size: 13pt; color: #1e293b; padding: 8px 10px; border-bottom: 2px solid #0f172a; }
        .kpi-num { font-weight: bold; color: #0f172a; }
        .highlight { background-color: #fef08a; }
      </style>
    </head>
    <body>
      <div class="title">SS SUPER MARKET - WEEKLY CONSOLIDATED BUSINESS REPORT</div>
      <p><b>Period:</b> ${r.label} | <b>Auto-Updated:</b> ${nowStr} | <b>Next Schedule:</b> ${new Date(r.nextScheduledUpdate).toLocaleDateString('en-IN')}</p>
      
      <div class="section-header">1. EXECUTIVE KPI SUMMARY</div>
      <table>
        <tr><th>Metric / அளவீடு</th><th>Amount / Count</th><th>Description</th></tr>
        <tr><td>Total E-Commerce Revenue</td><td class="kpi-num">Rs. ${r.summary.totalRevenue}</td><td>Gross sales from online supermarket orders</td></tr>
        <tr><td>Total Grocery Orders</td><td class="kpi-num">${r.summary.totalOrders}</td><td>Delivered: ${r.summary.deliveredOrders}, Pending: ${r.summary.pendingOrders}</td></tr>
        <tr><td>Average Order Value</td><td class="kpi-num">Rs. ${r.summary.averageOrderValue}</td><td>Per customer basket size</td></tr>
        <tr><td>Scratch Bills Verified</td><td class="kpi-num">${r.summary.totalRedeemedBills}</td><td>Total verified customer bills</td></tr>
        <tr><td>Prizes Handed Over</td><td class="kpi-num">${r.summary.totalPrizeClaims}</td><td>Claimed customer surprise gifts</td></tr>
        <tr><td>Staff Products Uploaded</td><td class="kpi-num">${r.summary.totalStaffProductsUploaded} items</td><td>Uploaded by store staff</td></tr>
        <tr><td>Staff Salary Payout (@ Rs.2 + Rs.50)</td><td class="kpi-num">Rs. ${r.summary.totalStaffApprovedEarnings}</td><td>Staff remuneration payable</td></tr>
      </table>

      <div class="section-header">2. STAFF TASKS & SALARY PAYROLL</div>
      <table>
        <tr><th>Staff Name</th><th>User ID</th><th>Uploaded</th><th>Approved</th><th>Salary @ Rs.2</th><th>Daily Bonus Rs.50</th><th>Total Earned</th></tr>
        ${r.staffPayroll
          .map(
            (s) => `
          <tr>
            <td><b>${s.staffName}</b></td>
            <td>${s.staffUsername}</td>
            <td>${s.totalUploaded}</td>
            <td>${s.totalApproved}</td>
            <td>Rs. ${s.totalApproved * 2}</td>
            <td>Rs. ${s.todayMilestoneBonus}</td>
            <td><b>Rs. ${s.totalApprovedEarnings}</b></td>
          </tr>`
          )
          .join('')}
      </table>

      <div class="section-header">3. ORDERS BREAKDOWN</div>
      <table>
        <tr><th>Order ID</th><th>Date</th><th>Customer</th><th>Phone</th><th>Total (Rs.)</th><th>Payment</th><th>Status</th></tr>
        ${r.orders
          .slice(0, 50)
          .map(
            (o) => `
          <tr>
            <td>${o.id}</td>
            <td>${new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
            <td>${o.customerName || 'Valued Customer'}</td>
            <td>${o.customerPhone}</td>
            <td><b>Rs. ${o.totalAmount}</b></td>
            <td>${o.paymentMethod || 'COD'}</td>
            <td>${o.orderStatus}</td>
          </tr>`
          )
          .join('')}
      </table>
    </body>
    </html>
  `;

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `SS_Super_Market_Weekly_Report_${r.weekKey}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
