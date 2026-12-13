"use client";

import { useEffect, useState } from "react";
import type { AiExtractedCallSheet } from "@/lib/ai-fill";

type AiFillModalProps = {
  open: boolean;
  onClose: () => void;
  onApply: (data: AiExtractedCallSheet) => void;
};

export function AiFillModal({ open, onClose, onApply }: AiFillModalProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || loading) {
      if (!text.trim()) setError("Please paste scenes or shoot notes first.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/ai-fill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim() }),
      });

      const payload = (await res.json().catch(() => null)) as
        | (AiExtractedCallSheet & { error?: string })
        | null;

      if (!res.ok || !payload) {
        setError(
          payload?.error || "Could not fill from that text. Please try again.",
        );
        return;
      }

      const hasAnyData =
        Boolean(payload.date) ||
        Boolean(payload.location) ||
        Boolean(payload.callTime) ||
        payload.scenes.length > 0 ||
        payload.cast.length > 0;

      if (!hasAnyData) {
        setError("No call sheet details were found in that text.");
        return;
      }

      onApply(payload);
      setText("");
      setError(null);
      onClose();
    } catch {
      setError("Network error while contacting AI helper.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 print:hidden"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-fill-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] rounded-[12px] border border-hairline bg-surface p-4 lg:p-6 shadow-[var(--shadow-sheet)]"
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="ai-fill-title"
            className="font-heading text-[18px] lg:text-[20px] font-medium leading-[1.2] text-text"
          >
            Paste with AI
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close AI paste dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-sm text-text-mute hover:text-text focus:outline-none disabled:opacity-50 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <p className="mt-1.5 text-xs lg:text-[13px] text-text-mute">
          Paste a scene list, cast call times, or shoot details to fill the available fields.
        </p>

        <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder={"20 Dec 2026, Fort Kochi, Call 6:00 AM\n12A - Sit-out conversation at 7:00 AM\n13 - Family breakfast at 11:30 AM\nArjun Menon (Hari) - 6:00 AM"}
            className="w-full rounded-[6px] border border-hairline-input bg-bg px-3 py-2.5 text-sm leading-[1.5] text-text placeholder:text-text-mute focus:border-focus focus:outline-none resize-y"
          />

          {error && (
            <p
              role="alert"
              className="rounded-[8px] border border-sheet-accent/60 bg-bg px-3 py-2 text-xs lg:text-[13px] text-text"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="inline-flex items-center justify-center rounded-full border border-hairline-input bg-transparent px-3 py-2 text-xs font-medium leading-[1.4] text-text transition-colors hover:border-text/60 focus:outline-none disabled:opacity-50 cursor-pointer lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[14px] lg:leading-[1.5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center rounded-full bg-primary px-4 py-2.5 text-xs font-medium leading-[1.4] text-text transition-colors active:bg-primary-press focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[16px] lg:leading-[1.5]"
            >
              {loading ? "Filling..." : "Fill sheet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
