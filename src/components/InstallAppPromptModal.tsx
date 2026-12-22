import React, { useState, useEffect } from 'react';
import {
  Download,
  Smartphone,
  CheckCircle2,
  Share,
  ExternalLink,
  Gift,
  Bell,
  Zap,
  X
} from 'lucide-react';
import { SSLogo } from './SSLogo';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallAppPromptModalProps {
  onVisibilityChange?: (isVisible: boolean) => void;
}

export const InstallAppPromptModal: React.FC<InstallAppPromptModalProps> = ({
  onVisibilityChange
}) => {
  const {
    isInstallable,
    isInstalled,
    isStandalone,
    isIOS,
    justInstalled,
    dismissedThisSession,
    install,
    markManualInstalled,
    dismissForSession,
    clearJustInstalled
  } = usePWAInstall();

  const [isInstalling, setIsInstalling] = useState(false);
  const [showManualHint, setShowManualHint] = useState(false);
  const [installMessage, setInstallMessage] = useState<string | null>(null);

  const shouldShowPrompt =
    !isStandalone && (!isInstalled || justInstalled) && (!dismissedThisSession || justInstalled);

  useEffect(() => {
    onVisibilityChange?.(shouldShowPrompt);
  }, [shouldShowPrompt, onVisibilityChange]);

  if (!shouldShowPrompt) {
    return null;
  }

  const handleInstallClick = async () => {
    setInstallMessage(null);
    if (isInstallable) {
      setIsInstalling(true);
      const outcome = await install();
      setIsInstalling(false);
      if (outcome === 'dismissed') {
        setInstallMessage('Install cancelled. You can tap Install App anytime to add it to your home screen.');
      } else if (outcome === 'unavailable') {
        setShowManualHint(true);
      }
      return;
    }

    // iOS Safari or browser without native beforeinstallprompt
    setShowManualHint(true);
  };

  const handleOpenApp = () => {
    clearJustInstalled();
    if (typeof window !== 'undefined' && !isStandalone) {
      // If still in browser tab right after install, reload root cleanly to enter the app
      window.location.href = '/';
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Install SS Super Market App"
    >
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden my-auto relative">
        <div className="h-2.5 bg-gradient-to-r from-[#E6007E] via-fuchsia-600 to-amber-500" />

        {!justInstalled && (
          <button
            type="button"
            id="btn-dismiss-install-session"
            onClick={dismissForSession}
            className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Continue in browser"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="p-6 sm:p-7 text-center space-y-5">
          <div className="flex flex-col items-center gap-2.5">
            <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 shadow-sm flex items-center justify-center p-1.5">
              <SSLogo size="sm" />
            </div>

            {justInstalled ? (
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>App Installed Successfully</span>
                </div>
                <h2 className="text-xl font-black text-slate-900">
                  SS Super Market Ready!
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                  The app is installed on your device. Tap below to open it, sign in, and enable notifications once.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <h2 className="text-xl font-black text-slate-900">
                  Install SS Super Market App
                </h2>
                <p className="text-xs font-bold text-[#E6007E]">
                  செயலியை ஒருமுறை நிறுவுங்கள் — உடனே திறக்கும்
                </p>
                <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                  Install once for instant app access. After installing, this prompt will not appear again unless the app is uninstalled.
                </p>
              </div>
            )}
          </div>

          {justInstalled ? (
            <button
              type="button"
              id="btn-open-installed-app"
              onClick={handleOpenApp}
              className="w-full min-h-[48px] py-3 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open App &amp; Sign In</span>
            </button>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <Zap className="w-4 h-4 text-amber-600 mx-auto" />
                  <p className="text-[10px] font-bold text-slate-700">Instant Open</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <Gift className="w-4 h-4 text-[#E6007E] mx-auto" />
                  <p className="text-[10px] font-bold text-slate-700">SS Rewards</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <Bell className="w-4 h-4 text-emerald-600 mx-auto" />
                  <p className="text-[10px] font-bold text-slate-700">Offer Alerts</p>
                </div>
              </div>

              {showManualHint && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs text-slate-700 space-y-2">
                  {isIOS ? (
                    <>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Share className="w-3.5 h-3.5 text-[#E6007E]" />
                        <span>Install on iPhone / iPad (Safari):</span>
                      </p>
                      <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
                        <li>
                          Tap the <strong>Share</strong> icon at the bottom of Safari.
                        </li>
                        <li>
                          Tap <strong>Add to Home Screen</strong>.
                        </li>
                        <li>
                          Tap <strong>Add</strong> — then open the app icon from your Home Screen.
                        </li>
                      </ol>
                      <button
                        type="button"
                        onClick={markManualInstalled}
                        className="mt-1.5 w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                      >
                        I Added It to Home Screen
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-[#E6007E]" />
                        <span>Install from Browser Menu:</span>
                      </p>
                      <p className="text-[11px] leading-relaxed">
                        Open your browser menu (<strong>⋮</strong>) in the top corner and tap{' '}
                        <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                      </p>
                    </>
                  )}
                </div>
              )}

              {installMessage && (
                <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {installMessage}
                </p>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  id="btn-install-app-now"
                  disabled={isInstalling}
                  onClick={handleInstallClick}
                  className="w-full min-h-[48px] py-3 px-5 rounded-2xl bg-gradient-to-r from-[#E6007E] to-fuchsia-700 hover:from-[#cc0070] hover:to-fuchsia-800 disabled:opacity-60 text-white font-black text-sm shadow-lg shadow-pink-500/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{isInstalling ? 'Installing...' : 'Install App Now'}</span>
                </button>

                <button
                  type="button"
                  onClick={dismissForSession}
                  className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Continue in Browser for Now
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
