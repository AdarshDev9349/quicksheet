"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatTime, isValidTime } from "@/lib/callsheet-fields";

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

type TimePickerProps = {
  id?: string;
  value: string; // "HH:MM" or ""
  onChange: (next: string) => void;
};

function parse24Hour(value: string): {
  hour12: number;
  minute: number;
  period: "AM" | "PM";
} | null {
  if (!isValidTime(value)) return null;
  const [hStr, mStr] = value.split(":");
  const h24 = Number(hStr);
  const minute = Number(mStr);
  return {
    hour12: h24 % 12 || 12,
    minute,
    period: h24 < 12 ? "AM" : "PM",
  };
}

function to24Hour(hour12: number, minute: number, period: "AM" | "PM"): string {
  const h24 =
    period === "AM"
      ? hour12 === 12
        ? 0
        : hour12
      : hour12 === 12
        ? 12
        : hour12 + 12;
  return `${String(h24).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function TimePicker({ id, value, onChange }: TimePickerProps) {
  const parsed = parse24Hour(value);
  const selectedHour = parsed?.hour12 ?? 9;
  const selectedMinute = parsed?.minute ?? 0;
  const selectedPeriod = parsed?.period ?? "AM";

  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const triggerEl = triggerRef.current;
      if (!triggerEl) return;
      const rect = triggerEl.getBoundingClientRect();
      const viewportHeight =
        window.visualViewport?.height ?? window.innerHeight;
      const viewportWidth = window.visualViewport?.width ?? window.innerWidth;
      const popoverWidth = popoverRef.current?.offsetWidth || 228;
      const popoverHeight = popoverRef.current?.offsetHeight || 224;

      const left = Math.max(
        8,
        Math.min(rect.left, viewportWidth - popoverWidth - 8),
      );
      const spaceBelow = viewportHeight - rect.bottom;
      const spaceAbove = rect.top;
      const top =
        spaceBelow >= popoverHeight + 8 || spaceBelow >= spaceAbove
          ? Math.max(8, Math.min(rect.bottom + 6, viewportHeight - popoverHeight - 8))
          : Math.max(8, rect.top - popoverHeight - 6);

      setPosition({ top, left });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const activeEls = popoverRef.current?.querySelectorAll("[data-selected='true']");
    activeEls?.forEach((el) => {
      el.scrollIntoView({ block: "center" });
    });

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        !triggerRef.current?.contains(target) &&
        !popoverRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  const displayText = formatTime(value);

  const selectHour = (h: number) => {
    onChange(to24Hour(h, parsed?.minute ?? 0, parsed?.period ?? "AM"));
  };

  const selectMinute = (m: number) => {
    onChange(to24Hour(parsed?.hour12 ?? 9, m, parsed?.period ?? "AM"));
  };

  const selectPeriod = (p: "AM" | "PM") => {
    onChange(to24Hour(parsed?.hour12 ?? 9, parsed?.minute ?? 0, p));
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full rounded-[6px] border border-hairline-input bg-surface px-3 py-2.5 text-sm leading-[1.4] flex items-center justify-between gap-2 focus:border-focus focus:outline-none cursor-pointer lg:min-h-10 lg:px-[12px] lg:py-[8px]"
      >
        <span
          className={
            displayText ? "text-text tabular-nums truncate" : "text-text-mute truncate"
          }
        >
          {displayText || "Select time"}
        </span>
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="w-4 h-4 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 3" />
        </svg>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Choose time"
            style={{ top: `${position.top}px`, left: `${position.left}px` }}
            className="fixed z-[60] w-[228px] rounded-[12px] border border-hairline bg-surface p-3 shadow-[var(--shadow-sheet)]"
          >
          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col">
              <span className="mb-1 text-center text-[11px] font-medium text-text-mute">
                Hour
              </span>
              <div className="h-[176px] overflow-y-auto flex flex-col gap-1 pr-0.5">
                {HOURS_12.map((h) => {
                  const active = parsed !== null && selectedHour === h;
                  return (
                    <button
                      key={h}
                      type="button"
                      data-selected={active ? "true" : undefined}
                      onClick={() => selectHour(h)}
                      className={`min-h-8 rounded-[6px] text-[13px] tabular-nums transition-colors focus:outline-none cursor-pointer ${
                        active
                          ? "bg-primary font-medium text-text"
                          : "text-text hover:bg-bg"
                      }`}
                    >
                      {String(h).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col">
              <span className="mb-1 text-center text-[11px] font-medium text-text-mute">
                Min
              </span>
              <div className="h-[176px] overflow-y-auto flex flex-col gap-1 pr-0.5">
                {MINUTES.map((m) => {
                  const active = parsed !== null && selectedMinute === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      data-selected={active ? "true" : undefined}
                      onClick={() => selectMinute(m)}
                      className={`min-h-8 rounded-[6px] text-[13px] tabular-nums transition-colors focus:outline-none cursor-pointer ${
                        active
                          ? "bg-primary font-medium text-text"
                          : "text-text hover:bg-bg"
                      }`}
                    >
                      {String(m).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col">
              <span className="mb-1 text-center text-[11px] font-medium text-text-mute">
                AM/PM
              </span>
              <div className="flex flex-col gap-1">
                {(["AM", "PM"] as const).map((period) => {
                  const active = parsed !== null && selectedPeriod === period;
                  return (
                    <button
                      key={period}
                      type="button"
                      onClick={() => selectPeriod(period)}
                      className={`min-h-9 rounded-[6px] text-[13px] font-medium transition-colors focus:outline-none cursor-pointer ${
                        active
                          ? "bg-primary text-text"
                          : "text-text hover:bg-bg"
                      }`}
                    >
                      {period}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="mt-auto min-h-9 rounded-full border border-hairline-input text-[12px] font-medium text-text hover:border-text/60 focus:outline-none cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
