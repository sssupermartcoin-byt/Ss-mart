import React, { useState, useEffect } from 'react';
import { CustomerAccount } from '../types';
import { soundEffects } from '../utils/audioEffects';
import { AIDoorAssistantModal } from './AIDoorAssistantModal';
import { Sparkles } from 'lucide-react';

interface AIAssistantDoorProps {
  customer?: CustomerAccount | null;
  onOpenScratch?: () => void;
  onOpenShopping?: () => void;
  onOpenGiftGuide?: () => void;
  onOpenWhatsApp?: () => void;
  onOpenCreateAccount?: () => void;
  onOpenScratchWithImage?: () => void;
  onOpenAdmin?: () => void;
  onOpenBillToPoints?: () => void;
  onOpenGoogleReview?: () => void;
  onOpenStaffWorkspace?: () => void;
}

export const AIAssistantDoor: React.FC<AIAssistantDoorProps> = ({
  customer,
  onOpenScratch,
  onOpenShopping,
  onOpenGiftGuide,
  onOpenWhatsApp,
  onOpenCreateAccount,
  onOpenScratchWithImage,
  onOpenAdmin,
  onOpenBillToPoints,
  onOpenGoogleReview,
  onOpenStaffWorkspace
}) => {
  // Requirement: "App open anathum main page open aganum ai option right side small circle button irukanum"
  // Keep the AI option right-side small circle button visible on main page by default
  const [isAIHidden, setIsAIHidden] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('ss_hide_ai_circle_btn') === 'true';
  });

  const [isAITabModalOpen, setIsAITabModalOpen] = useState(false);

  // Sync event listeners for toggle/hide/show
  useEffect(() => {
    const handleToggle = () => {
      setIsAIHidden((prev) => {
        const next = !prev;
        localStorage.setItem('ss_hide_ai_tab', next ? 'true' : 'false');
        return next;
      });
    };
    const handleShow = () => {
      setIsAIHidden(false);
      localStorage.setItem('ss_hide_ai_tab', 'false');
    };
    const handleHide = () => {
      setIsAIHidden(true);
      localStorage.setItem('ss_hide_ai_tab', 'true');
      setIsAITabModalOpen(false);
    };

    window.addEventListener('ss_toggle_ai_tab', handleToggle);
    window.addEventListener('ss_show_ai_tab', handleShow);
    window.addEventListener('ss_hide_ai_tab', handleHide);

    return () => {
      window.removeEventListener('ss_toggle_ai_tab', handleToggle);
      window.removeEventListener('ss_show_ai_tab', handleShow);
      window.removeEventListener('ss_hide_ai_tab', handleHide);
    };
  }, []);

  const customerDisplayName = customer?.name?.trim()
    ? customer.name.split(' ')[0]
    : 'பாஸ்';

  // Speech synthesizer helper for Tamil voice
  const speakGreeting = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const text = `சொல்லுங்க ${customerDisplayName} பாஸ்! welcome to sssmart.in AI! உங்களுக்கு என்ன உதவி வேணும்?`;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1.15;
      const voices = window.speechSynthesis.getVoices();
      const tamilVoice = voices.find(
        (v) => v.lang.includes('ta') || v.name.toLowerCase().includes('tamil')
      );
      if (tamilVoice) {
        utterance.voice = tamilVoice;
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      //
    }
  };

  const handleOpenAIModal = () => {
    try {
      soundEffects.playNotificationChime();
    } catch {}
    setIsAITabModalOpen(true);
    speakGreeting();
  };

  const handleCloseAIModal = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsAITabModalOpen(false);
  };

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // When AI tab is hidden and modal is closed, render nothing
  if (isAIHidden && !isAITabModalOpen) {
    return null;
  }

  return (
    <>
      {/* ======================================================== */}
      {/* RIGHT SIDE SMALL CIRCLE BUTTON FOR AI OPTION             */}
      {/* ======================================================== */}
      {!isAIHidden && (
        <div className="fixed right-4 sm:right-6 bottom-20 md:bottom-8 z-50 pointer-events-auto flex flex-col items-center gap-1 animate-fadeIn">
          <button
            type="button"
            id="btn-floating-ai-circle"
            onClick={handleOpenAIModal}
            className="group relative w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-tr from-pink-600 via-rose-600 to-amber-500 text-white shadow-[0_8px_25px_rgba(236,72,153,0.5)] hover:shadow-[0_12px_35px_rgba(236,72,153,0.7)] border-2 border-white/90 flex items-center justify-center transition-all duration-300 cursor-pointer active:scale-90 hover:scale-110 select-none"
            title="Open SS Smart AI Assistant (AI உதவி)"
            aria-label="Open SS Smart AI Assistant"
          >
            {/* Animated Glowing Ring */}
            <span className="absolute -inset-1 rounded-full bg-gradient-to-r from-pink-500 via-amber-400 to-rose-500 opacity-60 blur-xs group-hover:opacity-100 transition-opacity animate-pulse" />

            {/* Inner Circle Content: AI Avatar & Sparkle */}
            <div className="relative w-full h-full rounded-full flex flex-col items-center justify-center overflow-hidden">
              <span className="text-xl sm:text-2xl leading-none">👩‍💼</span>
              <span className="text-[9px] font-black tracking-tight leading-none text-amber-200 mt-0.5 flex items-center gap-0.5">
                <span>AI</span>
                <Sparkles className="w-2.5 h-2.5 text-amber-300 animate-spin-slow" />
              </span>
            </div>

            {/* Mini Live Status Ping Badge */}
            <span className="absolute top-0 right-0 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-white" />
            </span>
          </button>

          {/* Small Caption Pill with Hide button */}
          <div className="flex items-center gap-1 bg-white/95 px-2 py-0.5 rounded-full shadow-md border border-pink-200/80">
            <span className="text-[10px] font-black text-slate-800 pointer-events-none">
              AI உதவி
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsAIHidden(true);
                localStorage.setItem('ss_hide_ai_tab', 'true');
              }}
              className="text-slate-400 hover:text-rose-600 font-black text-[11px] leading-none ml-0.5 cursor-pointer"
              title="Hide AI tab"
              aria-label="Hide AI tab"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FULL AI ASSISTANT MODAL WITH 7 OPTIONS & PROMINENT CLOSE */}
      {/* ======================================================== */}
      <AIDoorAssistantModal
        isOpen={isAITabModalOpen}
        onClose={handleCloseAIModal}
        initialCustomer={customer}
        onOpenShopping={onOpenShopping}
        onOpenScratch={onOpenScratch}
        onOpenAdmin={onOpenAdmin}
        onOpenBillToPoints={onOpenBillToPoints}
        onOpenGoogleReview={onOpenGoogleReview}
        onOpenStaffWorkspace={onOpenStaffWorkspace}
      />
    </>
  );
};
