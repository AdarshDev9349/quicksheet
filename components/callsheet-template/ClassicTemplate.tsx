import type { CallSheet as CallSheetData } from "@/lib/callsheet-fields";
import { formatDate, formatTime, sortByTime } from "@/lib/callsheet-fields";

type ClassicTemplateProps = {
  sheet: CallSheetData;
  responsive?: boolean;
};

export function ClassicTemplate({
  sheet,
  responsive = false,
}: ClassicTemplateProps) {
  const sortedScenes = sortByTime(sheet.scenes);
  const sortedCast = sortByTime(sheet.cast);

  const formattedDate = formatDate(sheet.date) || "—";
  const formattedLocation = sheet.location.trim() || "—";
  const formattedCallTime = formatTime(sheet.callTime) || "—";

  const topRowClass = responsive
    ? "border border-sheet-border grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] py-[10px] sm:py-[14px] print:py-[14px]"
    : "border border-sheet-border grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] py-[14px]";

  const topCellClass = (hasBorderLeft: boolean) =>
    `${
      responsive
        ? "flex flex-col sm:flex-row gap-[6px] sm:gap-[10px] px-[7px] sm:px-[14px] print:flex-row print:gap-[10px] print:px-[14px]"
        : "flex flex-row gap-[10px] px-[14px]"
    } ${hasBorderLeft ? "border-l border-sheet-border" : ""} min-w-0 [overflow-wrap:anywhere]`;

  const topIconClass = responsive
    ? "w-[20px] h-[20px] sm:w-[26px] sm:h-[26px] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-sheet-accent print:w-[26px] print:h-[26px]"
    : "w-[26px] h-[26px] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-sheet-accent";

  const topLabelClass = responsive
    ? "font-heading text-sheet-accent font-bold uppercase text-[10px] sm:text-[12px] min-h-[2.4em] sm:min-h-0 mb-[6px] leading-[1.2] print:text-[12px] print:min-h-0"
    : "font-heading text-sheet-accent font-bold uppercase text-[12px] mb-[6px] leading-[1.2]";

  const topValueClass = responsive
    ? "text-[12px] sm:text-[14px] leading-[1.4] sm:leading-[1.5] print:text-[14px] print:leading-[1.5]"
    : "text-[14px] leading-[1.5]";

  const callTimeValueClass = responsive
    ? "text-[15px] sm:text-[18px] leading-[1.4] sm:leading-[1.5] tabular-nums print:text-[18px] print:leading-[1.5]"
    : "text-[18px] leading-[1.5] tabular-nums";

  return (
    <>
      <div className={topRowClass}>
        <div className={topCellClass(false)}>
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className={topIconClass}
          >
            <rect x="3" y="5" width="18" height="16" rx="1" />
            <path d="M3 10h18M8 2v5M16 2v5" />
          </svg>
          <div className="min-w-0">
            <p className={topLabelClass}>Shooting date</p>
            <p className={topValueClass}>{formattedDate}</p>
          </div>
        </div>

        <div className={topCellClass(true)}>
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className={topIconClass}
          >
            <path d="M12 22s7-7 7-13a7 7 0 0 0-14 0c0 6 7 13 7 13z" />
            <circle cx="12" cy="9" r="2.5" />
          </svg>
          <div className="min-w-0">
            <p className={topLabelClass}>Location / Address</p>
            <p className={topValueClass}>{formattedLocation}</p>
          </div>
        </div>

        <div className={topCellClass(true)}>
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className={topIconClass}
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 3" />
          </svg>
          <div className="min-w-0">
            <p className={topLabelClass}>General call time</p>
            <p className={callTimeValueClass}>{formattedCallTime}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[8px] mt-[8px] items-start">
        <section className="border border-sheet-border min-w-0">
          <h2 className="font-heading flex items-center gap-[8px] text-[13px] font-bold uppercase px-[10px] py-[8px] border-b border-sheet-border">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="w-[20px] h-[20px] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
            >
              <path d="M3 10h18v11H3zM3 10l-1-4 17-4 1 4zM8 5l3 3M13 4l3 3" />
            </svg>
            Scenes to be shot
          </h2>
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr>
                <th className="font-heading border border-sheet-border border-t-0 border-l-0 px-[8px] py-[6px] text-[11px] font-bold uppercase text-center align-middle [overflow-wrap:anywhere]">
                  Scene no.
                </th>
                <th className="font-heading border border-sheet-border border-t-0 px-[8px] py-[6px] text-[11px] font-bold uppercase text-center align-middle [overflow-wrap:anywhere]">
                  Description
                </th>
                <th className="font-heading border border-sheet-border border-t-0 border-r-0 px-[8px] py-[6px] text-[11px] font-bold uppercase text-center align-middle [overflow-wrap:anywhere]">
                  Time
                </th>
              </tr>
            </thead>
            <tbody className="[&>tr:last-child>td]:border-b-0">
              {sortedScenes.map((scene) => (
                <tr key={scene.id} className="break-inside-avoid">
                  <td className="border border-sheet-border border-l-0 px-[8px] py-[6px] h-[44px] text-center whitespace-nowrap align-middle [overflow-wrap:anywhere]">
                    {scene.number.trim() || "—"}
                  </td>
                  <td className="border border-sheet-border px-[8px] py-[6px] h-[44px] text-left align-middle [overflow-wrap:anywhere]">
                    {scene.description.trim() || "—"}
                  </td>
                  <td className="border border-sheet-border border-r-0 px-[8px] py-[6px] h-[44px] text-center whitespace-nowrap align-middle tabular-nums [overflow-wrap:anywhere]">
                    {formatTime(scene.time) || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="border border-sheet-border min-w-0">
          <h2 className="font-heading flex items-center gap-[8px] text-[13px] font-bold uppercase px-[10px] py-[8px] border-b border-sheet-border">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="w-[20px] h-[20px] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
            >
              <circle cx="9" cy="8" r="4" />
              <path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M18 15c3 .5 4 3 4 6" />
            </svg>
            Actors required
          </h2>
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr>
                <th className="font-heading border border-sheet-border border-t-0 border-l-0 px-[8px] py-[6px] text-[11px] font-bold uppercase text-center align-middle [overflow-wrap:anywhere]">
                  Actor name
                </th>
                <th className="font-heading border border-sheet-border border-t-0 px-[8px] py-[6px] text-[11px] font-bold uppercase text-center align-middle [overflow-wrap:anywhere]">
                  Character
                </th>
                <th className="font-heading border border-sheet-border border-t-0 border-r-0 px-[8px] py-[6px] text-[11px] font-bold uppercase text-center align-middle [overflow-wrap:anywhere]">
                  Call time
                </th>
              </tr>
            </thead>
            <tbody className="[&>tr:last-child>td]:border-b-0">
              {sortedCast.map((member) => (
                <tr key={member.id} className="break-inside-avoid">
                  <td className="border border-sheet-border border-l-0 px-[8px] py-[6px] h-[44px] text-left align-middle [overflow-wrap:anywhere]">
                    {member.name.trim() || "—"}
                  </td>
                  <td className="border border-sheet-border px-[8px] py-[6px] h-[44px] text-left align-middle [overflow-wrap:anywhere]">
                    {member.character.trim() || "—"}
                  </td>
                  <td className="border border-sheet-border border-r-0 px-[8px] py-[6px] h-[44px] text-center whitespace-nowrap align-middle tabular-nums [overflow-wrap:anywhere]">
                    {formatTime(member.time) || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
