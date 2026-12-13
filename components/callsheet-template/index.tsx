import type { CallSheet as CallSheetData } from "@/lib/callsheet-fields";
import { A4Frame } from "./A4Frame";
import { ClassicTemplate } from "./ClassicTemplate";

type CallSheetProps = {
  sheet: CallSheetData;
  layout?: "a4" | "responsive";
};

export function CallSheet({ sheet, layout = "a4" }: CallSheetProps) {
  if (layout === "responsive") {
    return (
      <div className="print-a4-sheet w-full max-w-[800px] mx-auto bg-sheet-bg text-sheet-text p-[8px] sm:p-[24px] shadow-[var(--shadow-sheet)]">
        <ClassicTemplate sheet={sheet} responsive />
      </div>
    );
  }

  return (
    <A4Frame>
      <ClassicTemplate sheet={sheet} />
    </A4Frame>
  );
}

export { A4Frame } from "./A4Frame";
export { ClassicTemplate } from "./ClassicTemplate";
