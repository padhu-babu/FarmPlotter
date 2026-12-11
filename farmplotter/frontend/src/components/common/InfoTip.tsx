import { useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";

interface InfoTipProps {
  label: string;
  tip: string;
  align?: "left" | "right" | "center";
  side?: "top" | "bottom";
}

/** Compact click/focus popover for inline field explanations without visual clutter. */
export function InfoTip({
  label,
  tip,
  align = "left",
  side = "top",
}: InfoTipProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const posClass =
    align === "right"
      ? "right-0"
      : align === "center"
        ? "left-1/2 -translate-x-1/2"
        : "left-0";
  const sideClass = side === "bottom" ? "top-full mt-1.5" : "bottom-full mb-1.5";

  return (
    <span ref={rootRef} className="relative inline-flex items-center align-middle">
      <button
        type="button"
        aria-label={`Info about ${label}`}
        aria-expanded={open}
        title={tip}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`inline-flex items-center justify-center w-4 h-4 rounded-full cursor-pointer transition-colors ${
          open
            ? "text-[#1F7A4C] bg-[#ECF7F0]"
            : "text-[#4A6355]/80 hover:text-[#1F7A4C] hover:bg-[#ECF7F0]"
        }`}
      >
        <Info className="w-3 h-3" />
      </button>
      {open && (
        <span
          role="tooltip"
          className={`absolute ${sideClass} ${posClass} z-50 w-56 rounded-xl bg-white border border-[#B8DEC6] shadow-lg px-2.5 py-2 text-[11px] font-normal leading-snug text-[#14261C] pointer-events-auto`}
        >
          {tip}
        </span>
      )}
    </span>
  );
}
