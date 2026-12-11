import React, { useState, useEffect } from 'react';

export interface NumericInputProps {
  value: number;
  onChange: (val: number) => void;
  className?: string;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  disabled?: boolean;
  decimals?: number;
}

export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onChange,
  className = '',
  placeholder = '0,00',
  prefix,
  suffix,
  disabled = false,
  decimals = 2,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [stringValue, setStringValue] = useState<string>(() => {
    if (value === undefined || value === null || isNaN(value)) return '0,00';
    return value.toFixed(decimals).replace('.', ',');
  });

  useEffect(() => {
    if (!isFocused) {
      if (value === undefined || value === null || isNaN(value)) {
        setStringValue('0,00');
      } else {
        setStringValue(value.toFixed(decimals).replace('.', ','));
      }
    }
  }, [value, isFocused, decimals]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value;
    raw = raw.replace(/\./g, ',');
    raw = raw.replace(/[^0-9,-]/g, '');

    const parts = raw.split(',');
    if (parts.length > 2) {
      raw = parts[0] + ',' + parts.slice(1).join('');
    }

    if (parts.length === 2 && parts[1].length > decimals) {
      raw = parts[0] + ',' + parts[1].slice(0, decimals);
    }

    setStringValue(raw);

    const normalized = raw.replace(',', '.');
    const parsed = parseFloat(normalized);

    if (!isNaN(parsed)) {
      onChange(parsed);
    } else if (raw.trim() === '' || raw === '-') {
      onChange(0);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (value !== undefined && value !== null && !isNaN(value)) {
      setStringValue(value.toFixed(decimals).replace('.', ','));
    }
  };

  return (
    <div className="relative flex items-center">
      {prefix && (
        <span className="absolute left-2.5 text-[11px] font-bold text-muted-foreground pointer-events-none">
          {prefix}
        </span>
      )}
      <input
        type="text"
        disabled={disabled}
        value={stringValue}
        onChange={handleChange}
        onFocus={() => setIsFocused(true)}
        onBlur={handleBlur}
        placeholder={placeholder}
        className={`${className} ${prefix ? 'pl-7' : ''} ${suffix ? 'pr-7' : ''}`}
      />
      {suffix && (
        <span className="absolute right-2.5 text-[11px] font-bold text-muted-foreground pointer-events-none">
          {suffix}
        </span>
      )}
    </div>
  );
};
