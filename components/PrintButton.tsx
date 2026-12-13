"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center justify-center rounded-full border border-hairline-input bg-transparent px-3 py-2 text-xs font-medium leading-[1.4] text-text transition-colors hover:border-text/60 focus:outline-none cursor-pointer lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[14px] lg:leading-[1.5]"
    >
      Download PDF
    </button>
  );
}
