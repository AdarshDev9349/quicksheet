"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isValidDate } from "@/lib/callsheet-fields";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

type DatePickerProps = {
  id?: string;
  value: string; // "YYYY-MM-DD" or ""
  onChange: (next: string) => void;
};

function parseYMD(value: string): { year: number; month: number; day: number } | null {
  if (!isValidDate(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  return { year: y, month: m - 1, day: d };
}

function formatTriggerDate(value: string): string {
  const parsed = parseYMD(value);
  if (!parsed) return "";
  return `${parsed.day} ${MONTHS[parsed.month]} ${parsed.year}`;
}

function toYMD(year: number, monthZeroBased: number, day: number): string {
  return `${year}-${String(monthZeroBased + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function DatePicker({ id, value, onChange }: DatePickerProps) {
  const parsedValue = parseYMD(value);

  const [open, setOpen] = useState(false);
  const [currentYear, setCurrentYear] = useState(2026);
  const [viewYear, setViewYear] = useState(parsedValue?.year ?? 2026);
  const [viewMonth, setViewMonth] = useState(parsedValue?.month ?? 0);
  const [position, setPosition] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const now = new Date();
    setCurrentYear(now.getFullYear());
    if (!parseYMD(value)) {
      setViewYear(now.getFullYear());
      setViewMonth(now.getMonth());
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (parsedValue) {
      setViewYear(parsedValue.year);
      setViewMonth(parsedValue.month);
    }
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const triggerEl = triggerRef.current;
      if (!triggerEl) return;
      const rect = triggerEl.getBoundingClientRect();
      const viewportHeight =
        window.visualViewport?.height ?? window.innerHeight;
      const viewportWidth = window.visualViewport?.width ?? window.innerWidth;
      const popoverWidth = popoverRef.current?.offsetWidth || 280;
      const popoverHeight = popoverRef.current?.offsetHeight || 310;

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

  const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const daysInMonth = new Date(
    Date.UTC(viewYear, viewMonth + 1, 0),
  ).getUTCDate();

  const years: number[] = [];
  const minYear = Math.min(currentYear - 2, viewYear);
  const maxYear = Math.max(currentYear + 6, viewYear);
  for (let y = minYear; y <= maxYear; y += 1) {
    years.push(y);
  }

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const displayText = formatTriggerDate(value);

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
        <span className={displayText ? "text-text truncate" : "text-text-mute truncate"}>
          {displayText || "Select date"}
        </span>
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="w-4 h-4 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Choose shooting date"
            style={{ top: `${position.top}px`, left: `${position.left}px` }}
            className="fixed z-[60] w-[280px] rounded-[12px] border border-hairline bg-surface p-3 shadow-[var(--shadow-sheet)]"
          >
          <div className="mb-3 flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-hairline-input text-text-mute hover:text-text focus:outline-none cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="w-4 h-4 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Month"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="h-8 rounded-[6px] border border-hairline-input bg-bg px-2 text-[13px] font-medium text-text focus:border-focus focus:outline-none cursor-pointer"
              >
                {MONTHS.map((label, idx) => (
                  <option key={label} value={idx}>
                    {label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Year"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="h-8 rounded-[6px] border border-hairline-input bg-bg px-2 text-[13px] font-medium text-text tabular-nums focus:border-focus focus:outline-none cursor-pointer"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-hairline-input text-text-mute hover:text-text focus:outline-none cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="w-4 h-4 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {WEEKDAYS.map((day) => (
              <span
                key={day}
                className="text-[11px] font-medium text-text-mute py-1"
              >
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstWeekday }).map((_, idx) => (
              <span key={`empty-${idx}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const ymd = toYMD(viewYear, viewMonth, day);
              const isSelected = ymd === value;
              return (
                <button
                  key={ymd}
                  type="button"
                  onClick={() => {
                    onChange(ymd);
                    setOpen(false);
                  }}
                  className={`h-8 w-full rounded-[6px] text-[13px] tabular-nums transition-colors focus:outline-none cursor-pointer ${
                    isSelected
                      ? "bg-primary font-medium text-text"
                      : "text-text hover:bg-bg"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
