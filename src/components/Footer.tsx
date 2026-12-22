import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full max-w-5xl 2xl:max-w-6xl mx-auto px-2 py-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
      <div className="flex items-center gap-2">
        <span>SS Super Market</span>
        <span aria-hidden="true">·</span>
        <a
          href="https://sssmart.in"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-slate-700 hover:text-[#E6007E] hover:underline"
        >
          sssmart.in
        </a>
      </div>

      <div className="flex items-center gap-3">
        <a
          href="https://wa.me/917299399199?text=Hi%20SS%20Super%20Market,%20send%20me%20daily%20special%20offers!"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-emerald-700 hover:underline"
        >
          WhatsApp: 72993 99199
        </a>
      </div>
    </footer>
  );
};
