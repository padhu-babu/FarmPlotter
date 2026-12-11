import { useEffect, useState } from "react";

interface NumericInputProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: string | number;
  integer?: boolean;
  decimals?: number;
  className?: string;
  ariaLabel?: string;
}

function formatNumericValue(val: number, integer: boolean, decimals: number): string {
  if (!Number.isFinite(val)) return "0";
  if (integer) return String(Math.round(val));
  return String(Number(val.toFixed(decimals)));
}

export function NumericInput({
  value,
  onChange,
  min,
  max,
  step = "any",
  integer = false,
  decimals = 2,
  className = "",
  ariaLabel,
}: NumericInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() =>
    formatNumericValue(value, integer, decimals)
  );

  useEffect(() => {
    if (!focused) {
      setDraft(formatNumericValue(value, integer, decimals));
    }
  }, [value, focused, integer, decimals]);

  const clampValue = (num: number): number => {
    let next = integer ? Math.round(num) : num;
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    return next;
  };

  const commitDraft = () => {
    const trimmed = draft.trim();
    if (trimmed === "" || trimmed === "-" || trimmed === "." || trimmed === "-.") {
      const fallback = clampValue(value);
      setDraft(formatNumericValue(fallback, integer, decimals));
      return;
    }
    const parsed = integer ? Number(trimmed) : parseFloat(trimmed);
    if (!Number.isFinite(parsed)) {
      const fallback = clampValue(value);
      setDraft(formatNumericValue(fallback, integer, decimals));
      return;
    }
    const clamped = clampValue(parsed);
    onChange(clamped);
    setDraft(formatNumericValue(clamped, integer, decimals));
  };

  return (
    <input
      type="number"
      aria-label={ariaLabel}
      step={step}
      min={min}
      max={max}
      value={focused ? draft : formatNumericValue(value, integer, decimals)}
      onFocus={() => {
        setFocused(true);
        setDraft(formatNumericValue(value, integer, decimals));
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        const trimmed = raw.trim();
        if (
          trimmed === "" ||
          trimmed === "-" ||
          trimmed.endsWith(".") ||
          trimmed === "-."
        ) {
          return;
        }
        const parsed = integer ? Number(trimmed) : parseFloat(trimmed);
        if (!Number.isFinite(parsed)) return;
        if (min !== undefined && parsed < min) return;
        if (max !== undefined && parsed > max) return;
        onChange(integer ? Math.round(parsed) : parsed);
      }}
      onBlur={() => {
        setFocused(false);
        commitDraft();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          commitDraft();
          (e.target as HTMLInputElement).blur();
        }
      }}
      className={className}
    />
  );
}
