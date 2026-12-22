import React, { useState, useMemo } from 'react';
import { AdminUser, StaffSalaryPayment, StaffSalaryAdvance } from '../../types';
import {
  getStaffSalaryPayments,
  getStaffAdvances,
  recordStaffSalaryPayment,
  recordStaffAdvance,
  deleteStaffAdvance,
  getStaffSalaryOverview,
  exportSalaryPaymentsToCSV
} from '../../utils/staffSalaryEngine';
import { getAllStaffAccountsSummary } from '../../utils/staffTaskEngine';
import { getAdminUsers } from '../../utils/adminUsers';
import {
  IndianRupee,
  Wallet,
  TrendingUp,
  FileSpreadsheet,
  Download,
  PlusCircle,
  CheckCircle2,
  Clock,
  Printer,
  Calendar,
  Layers,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Building2,
  AlertCircle,
  X,
  FileText
} from 'lucide-react';
import { SSLogo } from '../SSLogo';

interface StaffSalaryTabProps {
  currentAdmin?: AdminUser | null;
  showToast: (msg: string) => void;
}

export const StaffSalaryTab: React.FC<StaffSalaryTabProps> = ({ currentAdmin, showToast }) => {
  const [users, setUsers] = useState<AdminUser[]>(() =>
    getAdminUsers().filter((u) => u.status === 'active' && !u.isSuperAdmin)
  );
  const [payments, setPayments] = useState<StaffSalaryPayment[]>(() => getStaffSalaryPayments());
  const [advances, setAdvances] = useState<StaffSalaryAdvance[]>(() => getStaffAdvances());

  // Modal states
  const [payoutModalUser, setPayoutModalUser] = useState<AdminUser | null>(null);
  const [advanceModalUser, setAdvanceModalUser] = useState<AdminUser | null>(null);
  const [payslipPayment, setPayslipPayment] = useState<StaffSalaryPayment | null>(null);

  // Payout Form State
  const [payoutMonth, setPayoutMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [basePayInput, setBasePayInput] = useState<number>(0);
  const [taskEarningsInput, setTaskEarningsInput] = useState<number>(0);
  const [milestoneBonusInput, setMilestoneBonusInput] = useState<number>(0);
  const [otherIncentivesInput, setOtherIncentivesInput] = useState<number>(0);
  const [advanceDeductionInput, setAdvanceDeductionInput] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<'cash' | 'gpay_upi' | 'bank_transfer'>('gpay_upi');
  const [transactionRef, setTransactionRef] = useState('');
  const [payoutNotes, setPayoutNotes] = useState('');

  // Advance Form State
  const [advanceAmount, setAdvanceAmount] = useState<number>(1000);
  const [advanceReason, setAdvanceReason] = useState('');

  const refreshData = () => {
    setUsers(getAdminUsers().filter((u) => u.status === 'active' && !u.isSuperAdmin));
    setPayments(getStaffSalaryPayments());
    setAdvances(getStaffAdvances());
  };

  // Compute overviews
  const staffOverviews = useMemo(() => {
    return users.map((u) => getStaffSalaryOverview(u));
  }, [users, payments, advances]);

  const totalDisbursed = useMemo(() => {
    return payments.reduce((acc, p) => acc + (p.netPaid || 0), 0);
  }, [payments]);

  const totalPendingAdvances = useMemo(() => {
    return advances.filter((a) => a.status === 'pending').reduce((acc, a) => acc + a.amount, 0);
  }, [advances]);

  const totalMonthlyBasePayroll = useMemo(() => {
    return staffOverviews.reduce((acc, o) => acc + o.baseSalary, 0);
  }, [staffOverviews]);

  // Open payout modal
  const handleOpenPayout = (user: AdminUser) => {
    const overview = getStaffSalaryOverview(user);
    setPayoutModalUser(user);
    setBasePayInput(overview.baseSalary);
    setTaskEarningsInput(overview.taskEarnings);
    setMilestoneBonusInput(overview.milestoneBonus);
    setOtherIncentivesInput(0);
    setAdvanceDeductionInput(overview.pendingAdvances);
    setPaymentMode(user.bankDetails?.upiId ? 'gpay_upi' : 'cash');
    setTransactionRef('');
    setPayoutNotes(`Monthly salary for ${payoutMonth} with product upload remuneration`);
  };

  const netPayableCalculated = Math.max(
    0,
    basePayInput + taskEarningsInput + milestoneBonusInput + otherIncentivesInput - advanceDeductionInput
  );

  const handleSubmitPayout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutModalUser) return;

    const res = recordStaffSalaryPayment({
      staffId: payoutModalUser.id,
      staffUsername: payoutModalUser.username,
      staffName: payoutModalUser.fullName,
      monthYear: payoutMonth,
      baseSalary: Number(basePayInput) || 0,
      taskEarnings: Number(taskEarningsInput) || 0,
      milestoneBonus: Number(milestoneBonusInput) || 0,
      otherIncentives: Number(otherIncentivesInput) || 0,
      advanceDeductions: Number(advanceDeductionInput) || 0,
      netPaid: netPayableCalculated,
      paymentMode,
      transactionRef: transactionRef.trim() || undefined,
      paidBy: currentAdmin?.username || 'admin',
      notes: payoutNotes.trim() || undefined
    });

    if (res.success && res.payment) {
      showToast(`✅ ₹${netPayableCalculated} சம்பளம் "${payoutModalUser.fullName}"-க்கு பதிவு செய்யப்பட்டது!`);
      setPayoutModalUser(null);
      refreshData();
      setPayslipPayment(res.payment);
    } else {
      alert(res.error || 'Failed to record salary payment');
    }
  };

  const handleOpenAdvance = (user: AdminUser) => {
    setAdvanceModalUser(user);
    setAdvanceAmount(1000);
    setAdvanceReason('');
  };

  const handleSubmitAdvance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!advanceModalUser) return;
    if (advanceAmount <= 0) {
      alert('Enter a valid amount');
      return;
    }

    const res = recordStaffAdvance({
      staffId: advanceModalUser.id,
      staffUsername: advanceModalUser.username,
      staffName: advanceModalUser.fullName,
      amount: Number(advanceAmount),
      reason: advanceReason.trim() || 'Staff salary advance',
      approvedBy: currentAdmin?.username || 'admin'
    });

    if (res.success) {
      showToast(`✅ ₹${advanceAmount} முன்பணம் "${advanceModalUser.fullName}"-க்கு பதிவு செய்யப்பட்டது.`);
      setAdvanceModalUser(null);
      refreshData();
    } else {
      alert(res.error || 'Failed to record advance');
    }
  };

  return (
    <div className="space-y-6">
      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Total Disbursed</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">₹{totalDisbursed.toLocaleString()}</div>
          <p className="text-[11px] text-slate-500 font-medium">All salary payouts to date</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Base Payroll</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">₹{totalMonthlyBasePayroll.toLocaleString()}</div>
          <p className="text-[11px] text-slate-500 font-medium">Monthly fixed salary commitments</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Active Advances</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-700">₹{totalPendingAdvances.toLocaleString()}</div>
          <p className="text-[11px] text-slate-500 font-medium">To be deducted from upcoming pay</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Product Task Rate</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-900">₹2 / Item</div>
          <p className="text-[11px] text-slate-500 font-medium">+ ₹50 bonus for 50 uploads/day</p>
        </div>
      </div>

      {/* Staff Salary Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-emerald-600" />
              <span>Staff Salary &amp; Remuneration Roster (ஊதியப் பட்டியல்)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Fixed salary, approved product uploads (₹2/item) and pending advances
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportSalaryPaymentsToCSV(payments)}
              className="py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer border border-slate-200"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Ledger CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Staff Details</th>
                <th className="py-2.5 px-3">Base Salary</th>
                <th className="py-2.5 px-3">Task Uploads (₹2)</th>
                <th className="py-2.5 px-3">Daily 50 Bonus</th>
                <th className="py-2.5 px-3">Pending Advances</th>
                <th className="py-2.5 px-3">Net Estimated</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staffOverviews.map((ov) => (
                <tr key={ov.user.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-900">{ov.user.fullName}</div>
                    <div className="text-[11px] text-slate-500 font-medium">
                      {ov.department} • <span className="font-mono">@{ov.user.username}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-slate-900">
                    ₹{ov.baseSalary.toLocaleString()}
                    <span className="text-[10px] text-slate-400 font-normal"> /mo</span>
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-emerald-700">
                    +₹{ov.taskEarnings.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-purple-700">
                    +₹{ov.milestoneBonus.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-amber-700">
                    {ov.pendingAdvances > 0 ? `-₹${ov.pendingAdvances.toLocaleString()}` : '₹0'}
                  </td>
                  <td className="py-3 px-3 font-mono font-black text-slate-900 text-sm">
                    ₹{ov.netPayableEstimate.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenAdvance(ov.user)}
                        className="py-1 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] cursor-pointer border border-amber-200"
                        title="Give Salary Advance"
                      >
                        + Advance
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenPayout(ov.user)}
                        className="py-1 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer shadow-xs"
                      >
                        Pay Salary
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disbursed Payments History */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
          <Clock className="w-4 h-4 text-slate-500" />
          <span>Salary Disbursement Ledger ({payments.length} Payments Recorded)</span>
        </h3>

        {payments.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">No salary disbursements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Staff Name</th>
                  <th className="py-2.5 px-3">Period</th>
                  <th className="py-2.5 px-3">Base</th>
                  <th className="py-2.5 px-3">Incentives</th>
                  <th className="py-2.5 px-3">Deductions</th>
                  <th className="py-2.5 px-3">Net Disbursed</th>
                  <th className="py-2.5 px-3">Mode</th>
                  <th className="py-2.5 px-3 text-right">Pay Slip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                      {new Date(p.paidAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{p.staffName}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{p.monthYear}</td>
                    <td className="py-2.5 px-3 font-mono">₹{p.baseSalary.toLocaleString()}</td>
                    <td className="py-2.5 px-3 font-mono text-emerald-700">
                      +₹{(p.taskEarnings + p.milestoneBonus + (p.otherIncentives || 0)).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-amber-700">
                      {p.advanceDeductions > 0 ? `-₹${p.advanceDeductions.toLocaleString()}` : '₹0'}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-black text-slate-900">
                      ₹{p.netPaid.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 uppercase">
                        {p.paymentMode}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setPayslipPayment(p)}
                        className="p-1 px-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] cursor-pointer inline-flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3" />
                        <span>Slip</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: PAY SALARY / DISBURSEMENT */}
      {payoutModalUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 border border-slate-200 shadow-xl my-8">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Disburse Salary (சம்பளம் வழங்குதல்)
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Staff: <span className="font-bold text-slate-800">{payoutModalUser.fullName}</span> (@{payoutModalUser.username})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayoutModalUser(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayout} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Salary Month:</label>
                  <input
                    type="month"
                    value={payoutMonth}
                    onChange={(e) => setPayoutMonth(e.target.value)}
                    required
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Payment Mode:</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as any)}
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="gpay_upi">GPay / UPI Transfer</option>
                    <option value="bank_transfer">Bank NEFT / IMPS</option>
                    <option value="cash">Counter Cash Handover</option>
                  </select>
                </div>
              </div>

              {/* Earnings Breakdown */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2.5">
                <div className="font-black text-slate-800 text-[11px] uppercase tracking-wider">
                  Remuneration Breakdown
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-600 block mb-0.5">Base Pay (₹):</label>
                    <input
                      type="number"
                      value={basePayInput}
                      onChange={(e) => setBasePayInput(Number(e.target.value))}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-white border border-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-0.5">Task Uploads ₹2/item (₹):</label>
                    <input
                      type="number"
                      value={taskEarningsInput}
                      onChange={(e) => setTaskEarningsInput(Number(e.target.value))}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-white border border-slate-200 font-bold text-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-0.5">Daily 50 Bonuses (₹):</label>
                    <input
                      type="number"
                      value={milestoneBonusInput}
                      onChange={(e) => setMilestoneBonusInput(Number(e.target.value))}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-white border border-slate-200 font-bold text-purple-700"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-0.5">Advance Deductions (₹):</label>
                    <input
                      type="number"
                      value={advanceDeductionInput}
                      onChange={(e) => setAdvanceDeductionInput(Number(e.target.value))}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-white border border-slate-200 font-bold text-amber-700"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span className="font-bold text-slate-800">Net Payable Amount (வழங்கப்படும் தொகை):</span>
                  <span className="font-black text-base text-slate-900 font-mono">
                    ₹{netPayableCalculated.toLocaleString()}
                  </span>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Transaction Ref / UPI UTR / Voucher #:
                </label>
                <input
                  type="text"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="e.g. UPI-20260924-8921, Cash Voucher #12"
                  className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayoutModalUser(null)}
                  className="py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Confirm &amp; Disburse ₹{netPayableCalculated}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SALARY ADVANCE */}
      {advanceModalUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                Record Salary Advance (முன்பணம்)
              </h3>
              <button
                type="button"
                onClick={() => setAdvanceModalUser(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAdvance} className="space-y-4 text-xs">
              <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-900">
                Staff: <span className="font-bold">{advanceModalUser.fullName}</span> (@{advanceModalUser.username})
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Advance Amount (₹):</label>
                <input
                  type="number"
                  value={advanceAmount}
                  onChange={(e) => setAdvanceAmount(Number(e.target.value))}
                  required
                  min="100"
                  className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-sm"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Reason (காரணம்):</label>
                <input
                  type="text"
                  value={advanceReason}
                  onChange={(e) => setAdvanceReason(e.target.value)}
                  placeholder="e.g. Festival advance, emergency medical..."
                  className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdvanceModalUser(null)}
                  className="py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                >
                  Approve Advance ₹{advanceAmount}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: PAY SLIP PREVIEW & PRINT */}
      {payslipPayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 border border-slate-200 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <SSLogo size="sm" />
                <div>
                  <h3 className="text-sm font-black text-slate-900">SS Super Market</h3>
                  <p className="text-[10px] text-slate-500">Official Staff Salary Slip (ஊதிய ரசீது)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPayslipPayment(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div className="grid grid-cols-2 gap-2 text-slate-700">
                <div>
                  <span className="text-slate-400 block text-[10px]">Staff Name:</span>
                  <span className="font-bold text-slate-900">{payslipPayment.staffName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Month / Period:</span>
                  <span className="font-bold text-slate-900 font-mono">{payslipPayment.monthYear}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Payment ID:</span>
                  <span className="font-mono text-[11px]">{payslipPayment.id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Payment Mode:</span>
                  <span className="font-bold uppercase text-[11px]">{payslipPayment.paymentMode}</span>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-600">Base Monthly Salary:</span>
                  <span className="font-mono font-bold">₹{payslipPayment.baseSalary.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Product Upload Remuneration (₹2/item):</span>
                  <span className="font-mono font-bold">+₹{payslipPayment.taskEarnings.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-purple-700">
                  <span>Daily 150-Item Milestone Bonuses (₹50):</span>
                  <span className="font-mono font-bold">+₹{payslipPayment.milestoneBonus.toLocaleString()}</span>
                </div>
                {payslipPayment.advanceDeductions > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span>Advance Recovery Deductions:</span>
                    <span className="font-mono font-bold">-₹{payslipPayment.advanceDeductions.toLocaleString()}</span>
                  </div>
                )}
                <div className="border-t-2 border-slate-900 pt-2 flex justify-between text-sm font-black text-slate-900">
                  <span>Net Disbursed Pay (நிகர ஊதியம்):</span>
                  <span className="font-mono">₹{payslipPayment.netPaid.toLocaleString()}</span>
                </div>
              </div>

              {payslipPayment.transactionRef && (
                <div className="text-[11px] text-slate-500 font-mono bg-white p-2 rounded-lg border border-slate-200">
                  Ref: {payslipPayment.transactionRef}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Salary Slip</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
