import type { CallSheet as CallSheetData } from "@/lib/callsheet-fields";
import { A4Frame } from "./A4Frame";
import { ClassicTemplate } from "./ClassicTemplate";

type CallSheetProps = {
  sheet: CallSheetData;
};

export function CallSheet({ sheet }: CallSheetProps) {
  return (
    <A4Frame>
      <ClassicTemplate sheet={sheet} />
    </A4Frame>
  );
}

export { A4Frame } from "./A4Frame";
export { ClassicTemplate } from "./ClassicTemplate";
