import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Clock,
  CheckCircle2,
  RefreshCw,
  X,
  TrendingUp,
  ShoppingBag,
  Users,
  Award,
  Sparkles,
  ArrowRight,
  Info
} from 'lucide-react';
import {
  WeeklyReportData,
  checkAndAutoUpdateWeeklyReport,
  forceUpdateCurrentWeeklyReport,
  downloadWeeklyExcelCSV,
  downloadWeeklyExcelXLS,
  getStoredWeeklyReports
} from '../../utils/weeklyReportEngine';

interface AdminWeeklyReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminWeeklyReportModal: React.FC<AdminWeeklyReportModalProps> = ({
  isOpen,
  onClose
}) => {
  const [reportState, setReportState] = useState<{
    report: WeeklyReportData;
    didAutoUpdate: boolean;
  }>(() => checkAndAutoUpdateWeeklyReport());

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [downloadSuccessToast, setDownloadSuccessToast] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentReport = reportState.report;
  const archivedReports = getStoredWeeklyReports();

  const handleForceRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      const updated = forceUpdateCurrentWeeklyReport();
      setReportState({ report: updated, didAutoUpdate: false });
      setIsRefreshing(false);
      showToast('Weekly report synced with latest live transactions! 🟢');
    }, 600);
  };

  const handleDownloadCSV = (rep?: WeeklyReportData) => {
    downloadWeeklyExcelCSV(rep || currentReport);
    showToast(`Weekly Excel CSV report downloaded for ${rep?.label || currentReport.label}!`);
  };

  const handleDownloadXLS = (rep?: WeeklyReportData) => {
    downloadWeeklyExcelXLS(rep || currentReport);
    showToast(`Formatted Excel workbook downloaded!`);
  };

  const showToast = (msg: string) => {
    setDownloadSuccessToast(msg);
    setTimeout(() => setDownloadSuccessToast(null), 3500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/70 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-3xl sm:rounded-[2rem] shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col text-left">
        {/* Toast */}
        {downloadSuccessToast && (
          <div className="fixed top-6 right-6 z-50 p-4 rounded-2xl bg-emerald-900 text-white text-xs font-bold shadow-2xl flex items-center gap-2 border border-emerald-600 animate-slideDown">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{downloadSuccessToast}</span>
          </div>
        )}

        {/* Modal Header */}
        <div className="p-6 bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/30 flex items-center justify-center font-bold text-xl shadow-xs">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg sm:text-xl font-black tracking-tight">
                  Weekly Excel Report Automation (வாராந்திர எக்செல் அறிக்கை)
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500 text-slate-950">
                  Auto-Weekly
                </span>
              </div>
              <p className="text-xs text-emerald-200/90 mt-0.5">
                அட்மின் பேனலுக்கான வாராந்திர அறிக்கை தானாகவே 7 நாட்களுக்கு ஒருமுறை புதுப்பிக்கப்படுகிறது.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Status Banner */}
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-black uppercase tracking-wider text-emerald-900">
                  Weekly Schedule Active • தானியங்கி சுழற்சி
                </span>
              </div>
              <h4 className="text-base font-black text-slate-900">
                {currentReport.label}
              </h4>
              <p className="text-xs text-slate-600 font-medium">
                {currentReport.tamilLabel} • கடைசி அப்டேட்: {new Date(currentReport.lastAutoUpdatedAt).toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-emerald-800 font-bold flex items-center gap-1.5 mt-1">
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                <span>அடுத்த தானியங்கி அப்டேட்: {new Date(currentReport.nextScheduledUpdate).toLocaleDateString('en-IN')} (வாரத்திற்கு 1 முறை)</span>
              </p>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
              <button
                type="button"
                onClick={handleForceRefresh}
                disabled={isRefreshing}
                className="px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                title="Sync with current minute live sales"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Sync Live Data Now</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadCSV()}
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shadow-md transition-all cursor-pointer flex items-center gap-2 active:scale-98"
              >
                <Download className="w-4 h-4" />
                <span>Download Excel CSV (.csv)</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadXLS()}
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                title="Formatted Excel Spreadsheet"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <span>.XLS Format</span>
              </button>
            </div>
          </div>

          {/* Weekly Key Performance Indicators */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between text-slate-400 text-xs font-bold mb-1.5">
                <span>E-Commerce Sales</span>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-900">
                ₹{currentReport.summary.totalRevenue.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {currentReport.summary.totalOrders} total orders received
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between text-slate-400 text-xs font-bold mb-1.5">
                <span>Order Fulfillment</span>
                <ShoppingBag className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-blue-700">
                {currentReport.summary.deliveredOrders}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Delivered ({currentReport.summary.pendingOrders} pending)
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between text-slate-400 text-xs font-bold mb-1.5">
                <span>Staff Salary Payout</span>
                <Sparkles className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-amber-700">
                ₹{currentReport.summary.totalStaffApprovedEarnings.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {currentReport.summary.totalStaffProductsUploaded} products @ ₹2 + bonuses
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between text-slate-400 text-xs font-bold mb-1.5">
                <span>Scratch Gifts Handed</span>
                <Award className="w-4 h-4 text-fuchsia-600" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-fuchsia-700">
                {currentReport.summary.totalPrizeClaims}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                From {currentReport.summary.totalRedeemedBills} verified bills
              </p>
            </div>
          </div>

          {/* Section: Preview of What's inside the Excel */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-emerald-600" />
                <span>Included in This Weekly Excel File (எக்செல் அறிக்கையில் உள்ளவை):</span>
              </h4>
              <span className="text-[11px] font-bold text-slate-500">
                UTF-8 Unicode with Excel Compatibility
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs text-slate-700">
              <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Executive Weekly Financial Summary</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Full Orders Breakdown with Addresses</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Scratch &amp; Win Bills &amp; Prizes</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Staff Upload Earnings @ ₹2 &amp; ₹50 Bonuses</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Customer Loyalty Coin Balances</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Auto-Updated Every 7 Days</span>
              </div>
            </div>
          </div>

          {/* Archived Past Weeks */}
          {archivedReports.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span>Weekly Report Archives (முந்தைய வாரங்களின் அறிக்கைகள்)</span>
              </h4>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white">
                {archivedReports.map((arch) => (
                  <div
                    key={arch.id}
                    className="p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-xs sm:text-sm text-slate-900">
                          {arch.label}
                        </span>
                        {arch.weekKey === currentReport.weekKey && (
                          <span className="px-2 py-0.2 rounded-full text-[9px] font-black uppercase bg-emerald-100 text-emerald-800">
                            Current Week
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Revenue: ₹{arch.summary.totalRevenue} • Orders: {arch.summary.totalOrders} • Staff Salary: ₹{arch.summary.totalStaffApprovedEarnings}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadCSV(arch)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-600 text-slate-700 hover:text-emerald-700 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download .csv</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50 shrink-0 text-xs">
          <p className="text-slate-500 font-medium">
            SS Super Market • Automated Weekly Excel Pipeline
          </p>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
