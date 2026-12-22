import React, { useState } from 'react';
import { SSLogo } from './SSLogo';
import {
  ArrowLeft,
  Bell,
  LogOut,
  Volume2,
  VolumeX,
  ShieldCheck
} from 'lucide-react';
import { CustomerAccount } from '../types';
import { soundEffects } from '../utils/audioEffects';

interface HeaderProps {
  onOpenHistory?: () => void;
  onOpenAdmin?: () => void;
  onBackToAccount?: () => void;
  onLogout?: () => void;
  customerPhone?: string;
  customerName?: string;
  customer?: CustomerAccount | null;
  isAdminMode?: boolean;
  redeemedCount?: number;
  scratchCount?: number;
  currentStep: string;
  cartCount?: number;
  unreadNotificationsCount?: number;
  onOpenCart?: () => void;
  onOpenNotifications?: () => void;
  onOpenProfile?: () => void;
  onOpenScratch?: () => void;
  onOpenStore?: () => void;
  isScratchModeActive?: boolean;
  hasFullAdminAccess?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenAdmin,
  onBackToAccount,
  onLogout,
  isAdminMode = false,
  unreadNotificationsCount = 0,
  onOpenNotifications,
  isScratchModeActive = false,
  hasFullAdminAccess = false
}) => {
  const [isMuted, setIsMuted] = useState(soundEffects.getMuted());

  const handleToggleSound = () => {
    const newState = soundEffects.toggleMute();
    setIsMuted(newState);
  };

  if (isAdminMode) {
    return (
      <header className="w-full max-w-7xl 2xl:max-w-[1600px] mx-auto bg-white/95 backdrop-blur-md px-4 py-3 sm:px-6 rounded-2xl border border-slate-200 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 shrink-0">
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Customer View</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <SSLogo size="sm" showText={false} className="shrink-0" />
          <span className="text-base sm:text-lg font-black text-slate-900 tracking-tight whitespace-nowrap shrink-0">
            sssmart.in
          </span>
          <span className="text-xs text-slate-400 font-semibold hidden sm:inline">· Admin</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleSound}
            className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              isMuted
                ? 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'
                : 'bg-pink-50 text-[#E6007E] border-pink-200 hover:bg-pink-100'
            }`}
            title={isMuted ? 'Unmute sounds' : 'Mute sounds'}
            aria-label={isMuted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>
    );
  }

  return (
    <header className="w-full max-w-5xl 2xl:max-w-6xl mx-auto bg-white px-4 py-3 rounded-2xl border border-slate-200/90 flex items-center justify-between gap-4">
      {/* LEFT ZONE: Back arrow (in Scratch mode) + Logo + sssmart.in */}
      <div className="flex items-center gap-2.5 min-w-0">
        {isScratchModeActive && onBackToAccount && (
          <button
            type="button"
            onClick={onBackToAccount}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Back to Home"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        <SSLogo size="sm" showText={false} className="shrink-0" />
        <span className="text-base sm:text-xl font-black text-slate-900 tracking-tight whitespace-nowrap shrink-0">
          sssmart.in
        </span>
      </div>

      {/* RIGHT ZONE: Notifications Bell + Small Admin Login Portal Icon + (Logout in Scratch mode) */}
      <div className="flex items-center gap-2 shrink-0">
        {onOpenNotifications && (
          <button
            type="button"
            id="header-noticed-btn"
            onClick={onOpenNotifications}
            className="relative min-w-[44px] min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#E6007E] text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
        )}

        {onOpenAdmin && (
          <button
            type="button"
            id="header-admin-portal-btn"
            onClick={onOpenAdmin}
            className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 border ${
              hasFullAdminAccess
                ? 'px-3 bg-slate-900 hover:bg-slate-800 text-amber-300 border-slate-900 text-xs font-bold'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-200/80'
            }`}
            title={hasFullAdminAccess ? 'Open Full Admin Console' : 'Admin Login Portal'}
            aria-label={hasFullAdminAccess ? 'Open Full Admin Console' : 'Admin Login Portal'}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            {hasFullAdminAccess && <span className="hidden sm:inline whitespace-nowrap">Admin</span>}
          </button>
        )}

        {isScratchModeActive && onLogout && (
          <button
            type="button"
            id="header-logout-btn"
            onClick={onLogout}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Log out"
            aria-label="Log out"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        )}
      </div>
    </header>
  );
};
