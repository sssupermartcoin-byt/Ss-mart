import React, { useState } from 'react';
import { Barcode, Copy, Check } from 'lucide-react';

interface BarcodeDisplayProps {
  code: string;
  className?: string;
  showCodeText?: boolean;
  compact?: boolean;
}

export const BarcodeDisplay: React.FC<BarcodeDisplayProps> = ({
  code,
  className = '',
  showCodeText = true,
  compact = false,
}) => {
  const [copied, setCopied] = useState(false);

  // Normalize or fallback code
  const barcodeValue = code?.trim() || '8901234567890';

  // Deterministically generate bar pattern (black/white bars) from digits
  const bars = React.useMemo(() => {
    const pattern: number[] = [];
    // Start guard
    pattern.push(2, 1, 2);
    for (let i = 0; i < barcodeValue.length; i++) {
      const charCode = barcodeValue.charCodeAt(i) % 4;
      if (charCode === 0) pattern.push(1, 2, 1, 1);
      else if (charCode === 1) pattern.push(2, 1, 2, 1);
      else if (charCode === 2) pattern.push(1, 1, 3, 1);
      else pattern.push(2, 2, 1, 2);
    }
    // End guard
    pattern.push(2, 1, 2);
    return pattern;
  }, [barcodeValue]);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      navigator.clipboard.writeText(barcodeValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  if (compact) {
    return (
      <span
        onClick={handleCopy}
        title={`Barcode: ${barcodeValue} (Click to copy)`}
        className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 rounded border border-slate-200 transition-colors cursor-pointer select-none ${className}`}
      >
        <Barcode className="w-3 h-3 text-slate-500 shrink-0" />
        <span>{barcodeValue}</span>
        {copied ? (
          <Check className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
        ) : null}
      </span>
    );
  }

  return (
    <div
      onClick={handleCopy}
      title="Click to copy Barcode"
      className={`bg-white border border-slate-200 rounded-xl p-2.5 flex flex-col items-center justify-center hover:border-fuchsia-300 transition-all cursor-pointer group shadow-2xs ${className}`}
    >
      {/* Visual Barcode Lines */}
      <div className="flex items-end justify-center h-8 sm:h-9 w-full max-w-[190px] px-1 overflow-hidden">
        {bars.map((width, idx) => {
          const isBlack = idx % 2 === 0;
          return (
            <div
              key={idx}
              className={`h-full ${isBlack ? 'bg-slate-950' : 'bg-transparent'}`}
              style={{
                width: `${Math.max(1.5, width * 1.5)}px`,
                marginRight: '1px',
              }}
            />
          );
        })}
      </div>

      {/* Numerical barcode value underneath */}
      {showCodeText && (
        <div className="mt-1 flex items-center justify-between w-full max-w-[190px] px-1 text-[10px] font-mono font-bold text-slate-700">
          <span className="tracking-widest">
            {barcodeValue.slice(0, 1)} {barcodeValue.slice(1, 7)} {barcodeValue.slice(7)}
          </span>
          <span className="text-slate-400 group-hover:text-fuchsia-600 transition-colors">
            {copied ? (
              <span className="text-emerald-600 font-sans text-[9px]">Copied!</span>
            ) : (
              <Copy className="w-3 h-3" />
            )}
          </span>
        </div>
      )}
    </div>
  );
};
