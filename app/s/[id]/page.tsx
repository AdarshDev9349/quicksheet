import { get } from "@vercel/blob";
import Link from "next/link";
import { Suspense } from "react";
import { CallSheet } from "@/components/callsheet-template";
import { PrintButton } from "@/components/PrintButton";
import { validateCallSheet } from "@/lib/callsheet-fields";
import type { CallSheet as CallSheetData } from "@/lib/callsheet-fields";

const HEX_ID_RE = /^[0-9a-f]{12}$/;

async function fetchSharedSheet(id: string): Promise<CallSheetData | null> {
  if (!HEX_ID_RE.test(id)) return null;

  try {
    const result = await get(`sheets/${id}.json`, { access: "public" });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return null;
    }

    const text = await new Response(result.stream).text();
    const parsed: unknown = JSON.parse(text);
    const validated = validateCallSheet(parsed);
    return validated.ok ? validated.data : null;
  } catch {
    return null;
  }
}

async function SharedSheetContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sheet = await fetchSharedSheet(id);

  if (!sheet) {
    return (
      <main className="min-h-dvh bg-bg text-text p-4 lg:p-8 flex items-center justify-center">
        <div className="w-full max-w-[480px] rounded-[12px] border border-hairline bg-surface p-6 text-center">
          <h1 className="font-heading text-[24px] font-medium leading-[1.2] text-text">
            Call sheet not found
          </h1>
          <p className="mt-2 text-[14px] text-text-mute">
            This link may be invalid or no longer available.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full bg-primary px-4 py-2.5 text-xs font-medium leading-[1.4] text-text transition-colors active:bg-primary-press focus:outline-none lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[16px] lg:leading-[1.5]"
            >
              Go home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh overflow-x-hidden bg-bg text-text p-4 lg:p-8 print-reset">
      <div className="mx-auto w-full max-w-[794px] print-reset">
        <div className="mb-4 flex flex-wrap items-center justify-end gap-3 print:hidden">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-hairline-input bg-transparent px-3 py-2 text-xs font-medium leading-[1.4] text-text transition-colors hover:border-text/60 focus:outline-none lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[14px] lg:leading-[1.5]"
          >
            Make your own
          </Link>
          <PrintButton />
        </div>

        <CallSheet sheet={sheet} />
      </div>
    </main>
  );
}

export default function SharedSheetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-dvh bg-bg text-text p-4 lg:p-8 flex items-center justify-center">
          <p className="text-[16px] text-text-mute">Loading call sheet...</p>
        </main>
      }
    >
      <SharedSheetContent params={params} />
    </Suspense>
  );
}
