"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type LocationInputProps = {
  id?: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
};

export function LocationInput({
  id,
  value,
  onChange,
  placeholder,
  className = "",
  required,
}: LocationInputProps) {
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [hasTyped, setHasTyped] = useState(false);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 0, left: 0, width: 260 });

  const inputRef = useRef<HTMLInputElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!hasTyped) return;

    const query = value.trim();
    if (query.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/places?q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          setSuggestions([]);
          return;
        }
        const data = (await res.json()) as { suggestions?: string[] };
        const next = Array.isArray(data.suggestions) ? data.suggestions : [];
        setSuggestions(next);
        setActiveIndex(-1);
        if (next.length > 0) {
          setOpen(true);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, hasTyped]);

  const showDropdown = open && (loading || suggestions.length > 0);

  useLayoutEffect(() => {
    if (!showDropdown) return;

    const updatePosition = () => {
      const inputEl = inputRef.current;
      if (!inputEl) return;
      const rect = inputEl.getBoundingClientRect();
      const viewportHeight =
        window.visualViewport?.height ?? window.innerHeight;
      const viewportWidth = window.visualViewport?.width ?? window.innerWidth;
      const popoverHeight = popoverRef.current?.offsetHeight || 200;
      const width = Math.min(rect.width, viewportWidth - 16);

      const left = Math.max(
        8,
        Math.min(rect.left, viewportWidth - width - 8),
      );
      const spaceBelow = viewportHeight - rect.bottom;
      const spaceAbove = rect.top;
      const top =
        spaceBelow >= popoverHeight + 8 || spaceBelow >= spaceAbove
          ? Math.max(8, Math.min(rect.bottom + 6, viewportHeight - popoverHeight - 8))
          : Math.max(8, rect.top - popoverHeight - 6);

      setPosition({ top, left, width });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [showDropdown, suggestions.length, loading]);

  useEffect(() => {
    if (!showDropdown) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        !inputRef.current?.contains(target) &&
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
  }, [showDropdown]);

  const selectSuggestion = (suggestion: string) => {
    setHasTyped(false);
    setSuggestions([]);
    setOpen(false);
    setActiveIndex(-1);
    onChange(suggestion);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1,
      );
      return;
    }

    if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      selectSuggestion(suggestions[activeIndex]);
    }
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showDropdown}
        aria-controls={listId}
        value={value}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        onChange={(e) => {
          const nextValue = e.target.value;
          setHasTyped(true);
          setOpen(true);
          if (nextValue.trim().length < 2) {
            setSuggestions([]);
            setLoading(false);
          }
          onChange(nextValue);
        }}
        onFocus={() => {
          if (suggestions.length > 0) setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        className={className}
      />

      {showDropdown &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            id={listId}
            role="listbox"
            style={{
              top: `${position.top}px`,
              left: `${position.left}px`,
              width: `${position.width}px`,
            }}
            className="fixed z-[60] max-h-[220px] overflow-y-auto rounded-[12px] border border-hairline bg-surface p-1.5 shadow-[var(--shadow-sheet)]"
          >
            {loading && suggestions.length === 0 ? (
              <p className="px-3 py-2 text-xs text-text-mute">
                Searching places...
              </p>
            ) : (
              suggestions.map((item, idx) => (
                <button
                  key={item}
                  type="button"
                  role="option"
                  aria-selected={idx === activeIndex}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => selectSuggestion(item)}
                  className={`flex w-full items-start gap-2 rounded-[8px] px-3 py-2 text-left text-xs leading-[1.4] transition-colors focus:outline-none cursor-pointer ${
                    idx === activeIndex
                      ? "bg-primary text-text"
                      : "text-text hover:bg-bg"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
                  >
                    <path d="M12 22s7-7 7-13a7 7 0 0 0-14 0c0 6 7 13 7 13z" />
                    <circle cx="12" cy="9" r="2.5" />
                  </svg>
                  <span className="[overflow-wrap:anywhere]">{item}</span>
                </button>
              ))
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
