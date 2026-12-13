"use client";

import { useLayoutEffect, useRef, useState } from "react";

const A4_WIDTH = 794; // 210mm at 96dpi
const A4_MIN_HEIGHT = 1123; // 297mm at 96dpi

type A4FrameProps = {
  children: React.ReactNode;
};

export function A4Frame({ children }: A4FrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [sheetHeight, setSheetHeight] = useState(A4_MIN_HEIGHT);
  const [measured, setMeasured] = useState(false);

  useLayoutEffect(() => {
    const containerEl = containerRef.current;
    const sheetEl = sheetRef.current;
    if (!containerEl || !sheetEl) return;

    const update = () => {
      const availableWidth = containerEl.clientWidth;
      if (availableWidth > 0) {
        setScale(Math.min(1, availableWidth / A4_WIDTH));
        setMeasured(true);
      }
      setSheetHeight(sheetEl.offsetHeight || A4_MIN_HEIGHT);
    };

    update();

    const observer = new ResizeObserver(update);
    observer.observe(containerEl);
    observer.observe(sheetEl);

    return () => observer.disconnect();
  }, []);

  return (
    <div className="w-full max-w-[794px] mx-auto">
      <div
        ref={containerRef}
        className={`w-full print-a4-wrapper ${measured ? "overflow-visible" : "overflow-hidden"}`}
        style={measured ? { height: `${sheetHeight * scale}px` } : undefined}
      >
        <div
          ref={sheetRef}
          className="print-a4-sheet bg-sheet-bg text-sheet-text p-[24px] shadow-[var(--shadow-sheet)]"
          style={{
            width: `${A4_WIDTH}px`,
            minHeight: `${A4_MIN_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
