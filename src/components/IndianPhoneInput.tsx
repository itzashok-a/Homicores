import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { extractIndianTenDigits } from '../data/indianLocations';

interface IndianPhoneInputProps {
  value: string;
  onChange: (formattedPhone: string) => void;
  required?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  compact?: boolean;
}

/**
 * Composite +91 Indian mobile input: shoppers only type their 10-digit number
 * while +91 stays locked as a visual prefix and stored automatically.
 */
export const IndianPhoneInput: React.FC<IndianPhoneInputProps> = ({
  value,
  onChange,
  required = true,
  placeholder = '9876543210',
  ariaLabel = '10-digit mobile number',
  compact = false,
}) => {
  const digits = extractIndianTenDigits(value);
  const isComplete = digits.length === 10;

  return (
    <div
      className={`flex items-center rounded-xl border border-neutral-300 bg-white overflow-hidden focus-within:border-[#171717] transition-colors ${
        compact ? 'text-xs' : 'text-sm'
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-flex items-center gap-1.5 bg-neutral-50 border-r border-neutral-200 font-semibold text-[#171717] select-none shrink-0 ${
          compact ? 'px-2.5 py-2.5 text-xs' : 'px-3 py-2.5 text-sm'
        }`}
      >
        <span>🇮🇳</span>
        <span>+91</span>
      </span>
      <input
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        aria-label={ariaLabel}
        required={required}
        maxLength={10}
        pattern="[0-9]{10}"
        title="Enter your 10-digit mobile number (without +91)"
        value={digits}
        onChange={(e) => {
          const nextTen = extractIndianTenDigits(e.target.value);
          onChange(nextTen ? `+91 ${nextTen}` : '');
        }}
        placeholder={placeholder}
        className={`flex-1 min-w-0 bg-white focus:outline-none font-medium tracking-wide ${
          compact ? 'px-2.5 py-2.5 text-xs' : 'px-3 py-2.5 text-sm'
        }`}
      />
      {isComplete && !compact && (
        <CheckCircle2
          className="w-4 h-4 text-emerald-600 mr-3 shrink-0 pointer-events-none"
          aria-hidden="true"
        />
      )}
    </div>
  );
};
