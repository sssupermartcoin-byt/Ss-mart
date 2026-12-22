import React from 'react';
import { Receipt, IndianRupee, Sparkles, Trophy, Check } from 'lucide-react';
import { AppStep } from '../types';

interface StepProgressBarProps {
  currentStep: AppStep;
  onStepClick?: (step: AppStep) => void;
  whatsappNumber?: string;
  billNumber?: string;
  billAmount?: string;
}

export const StepProgressBar: React.FC<StepProgressBarProps> = ({
  currentStep,
  onStepClick,
  whatsappNumber,
  billNumber,
  billAmount
}) => {
  const getStepIndex = (step: AppStep): number => {
    switch (step) {
      case 'bill_number':
        return 1;
      case 'bill_amount':
        return 2;
      case 'scratch_card':
        return 3;
      case 'low_amount_result':
      case 'prize_revealed':
        return 4;
      default:
        return 1;
    }
  };

  const currentIndex = getStepIndex(currentStep);

  const cleanBillNumber = typeof billNumber === 'string' ? billNumber : '';
  const cleanBillAmount = typeof billAmount === 'string' ? billAmount : '';
  const cleanPhone = typeof whatsappNumber === 'string' ? whatsappNumber : '';

  const step1Subtitle = cleanBillNumber
    ? cleanBillNumber
    : cleanPhone && cleanPhone.length === 10
    ? `+91 ${cleanPhone.slice(0, 5)}...`
    : 'WhatsApp & Bill';

  const steps = [
    {
      id: 1,
      stepKey: 'bill_number' as AppStep,
      title: 'Customer & Bill',
      subtitle: step1Subtitle,
      icon: Receipt,
      canNavigateBack: true
    },
    {
      id: 2,
      stepKey: 'bill_amount' as AppStep,
      title: 'Bill Amount',
      subtitle: cleanBillAmount && parseFloat(cleanBillAmount) > 0 ? `₹${cleanBillAmount}` : 'Min ₹200',
      icon: IndianRupee,
      canNavigateBack: Boolean(cleanBillNumber)
    },
    {
      id: 3,
      stepKey: 'scratch_card' as AppStep,
      title: 'Scratch Card',
      subtitle: 'Rub & Reveal',
      icon: Sparkles,
      canNavigateBack: false
    },
    {
      id: 4,
      stepKey: 'prize_revealed' as AppStep,
      title: 'Prize Reward',
      subtitle: currentStep === 'low_amount_result' ? 'Below ₹200' : 'Claim Voucher',
      icon: Trophy,
      canNavigateBack: false
    }
  ];

  return (
    <nav aria-label="Step progress" className="w-full bg-white rounded-2xl sm:rounded-[2rem] border border-slate-200 shadow-xs p-3 sm:p-5">
      <div className="flex items-center justify-between relative max-w-2xl mx-auto">
        {/* Background connector line */}
        <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-slate-100 -z-0">
          <div
            className="h-full bg-gradient-to-r from-fuchsia-600 to-pink-600 transition-all duration-500 rounded-full"
            style={{
              width: `${((currentIndex - 1) / (steps.length - 1)) * 100}%`
            }}
          />
        </div>

        {/* Steps */}
        {steps.map((item) => {
          const isCompleted = item.id < currentIndex;
          const isCurrent = item.id === currentIndex;
          const Icon = item.icon;

          const isClickable =
            Boolean(onStepClick) &&
            isCompleted &&
            item.canNavigateBack &&
            currentStep !== 'scratch_card' &&
            currentStep !== 'prize_revealed';

          return (
            <button
              key={item.id}
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && onStepClick && onStepClick(item.stepKey)}
              className={`relative z-10 flex flex-col items-center group transition-all ${
                isClickable ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              <div
                className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center font-bold text-xs sm:text-sm transition-all shadow-xs ${
                  isCompleted
                    ? 'bg-emerald-600 text-white shadow-emerald-200'
                    : isCurrent
                    ? 'bg-gradient-to-br from-fuchsia-600 to-pink-600 text-white ring-4 ring-fuchsia-100 shadow-md shadow-fuchsia-200 scale-105'
                    : 'bg-white text-slate-400 border border-slate-200'
                }`}
              >
                {isCompleted ? (
                  <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                ) : (
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
              </div>

              <div className="mt-2 text-center">
                <p
                  className={`text-[11px] sm:text-xs font-bold leading-tight ${
                    isCurrent
                      ? 'text-fuchsia-700'
                      : isCompleted
                      ? 'text-slate-800'
                      : 'text-slate-400'
                  }`}
                >
                  {item.title}
                </p>
                <p className="text-[9px] sm:text-[10px] text-slate-400 font-mono hidden sm:block">
                  {item.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
