"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AiFillModal } from "@/components/AiFillModal";
import { CallSheet } from "@/components/callsheet-template";
import { Editor } from "@/components/Editor";
import type { AiExtractedCallSheet } from "@/lib/ai-fill";
import {
  EMPTY_CALL_SHEET,
  SAMPLE_CALL_SHEET,
  hasCallSheetData,
  isCallSheetComplete,
  isValidTime,
  parseDraftCallSheet,
} from "@/lib/callsheet-fields";
import type { CallSheet as CallSheetData } from "@/lib/callsheet-fields";

const DRAFT_STORAGE_KEY = "callsheet:draft:v1";
const DRAFT_EVENT = "callsheet:draft-changed";
const emptySubscribe = () => () => {};

function subscribeDraftStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(DRAFT_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(DRAFT_EVENT, callback);
  };
}

function getDraftSnapshot(): string | null {
  try {
    return localStorage.getItem(DRAFT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function HomeClient() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const rawStoredDraft = useSyncExternalStore(
    subscribeDraftStorage,
    getDraftSnapshot,
    () => null,
  );

  const savedDraft = useMemo<CallSheetData>(() => {
    if (!rawStoredDraft) return EMPTY_CALL_SHEET;
    try {
      const parsed = parseDraftCallSheet(JSON.parse(rawStoredDraft));
      if (parsed && hasCallSheetData(parsed)) {
        return parsed;
      }
    } catch {
      // Ignore malformed localStorage state
    }
    return EMPTY_CALL_SHEET;
  }, [rawStoredDraft]);

  const hasSavedDraft = useMemo(
    () => hasCallSheetData(savedDraft),
    [savedDraft],
  );

  const [aiSeedDraft, setAiSeedDraft] = useState<CallSheetData | null>(null);
  const [liveDraft, setLiveDraft] = useState<CallSheetData | null>(null);
  const [editorVersion, setEditorVersion] = useState(0);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  const [isSharing, setIsSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const canNativeShare =
    isClient && typeof navigator.share === "function";

  useEffect(() => {
    if (!isEditorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsEditorOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isEditorOpen]);

  const handleLiveChange = useCallback((nextLive: CallSheetData) => {
    setLiveDraft(nextLive);
  }, []);

  const handleSaveDraft = useCallback((nextSaved: CallSheetData) => {
    const hasIncompleteItems =
      nextSaved.scenes.some((s) => !isValidTime(s.time)) ||
      nextSaved.cast.some((c) => !isValidTime(c.time) || !c.character.trim());
    setAiSeedDraft(hasIncompleteItems ? nextSaved : null);
    setLiveDraft(nextSaved);
    const hasData = hasCallSheetData(nextSaved);
    setShareUrl(null);
    setShareError(null);
    setCopied(false);

    try {
      if (hasData) {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(nextSaved));
      } else {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
      window.dispatchEvent(new Event(DRAFT_EVENT));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const editorBaseDraft = aiSeedDraft ?? savedDraft;
  const activeDraft = liveDraft ?? editorBaseDraft;
  const hasData = hasCallSheetData(activeDraft);
  const displayedSheet = hasData ? activeDraft : SAMPLE_CALL_SHEET;
  const canExport = isCallSheetComplete(displayedSheet);
  const isDirty = JSON.stringify(activeDraft) !== JSON.stringify(savedDraft);
  const showSavedBadge = hasSavedDraft && !isDirty;

  const handleAiApply = useCallback(
    (extracted: AiExtractedCallSheet) => {
      const createId = () =>
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

      const nextDraft: CallSheetData = {
        date: extracted.date || activeDraft.date,
        location: extracted.location || activeDraft.location,
        callTime: extracted.callTime || activeDraft.callTime,
        scenes: [
          ...activeDraft.scenes,
          ...extracted.scenes.map((s) => ({
            id: createId(),
            number: s.number,
            description: s.description,
            time: s.time,
          })),
        ],
        cast: [
          ...activeDraft.cast,
          ...extracted.cast.map((c) => ({
            id: createId(),
            name: c.name,
            character: c.character,
            time: c.time,
          })),
        ],
      };

      setAiSeedDraft(nextDraft);
      setLiveDraft(nextDraft);
      setEditorVersion((v) => v + 1);
      setShareUrl(null);
      setShareError(null);
      setCopied(false);
    },
    [activeDraft],
  );

  const handleShareLink = async () => {
    if (!canExport || isSharing) return;
    setIsSharing(true);
    setShareError(null);
    setShareUrl(null);
    setCopied(false);

    try {
      const response = await fetch("/api/sheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(displayedSheet),
      });
      const payload = (await response.json().catch(() => null)) as {
        id?: string;
        error?: string;
      } | null;

      if (!response.ok || !payload?.id) {
        setShareError(
          payload?.error || "Failed to create share link. Please try again.",
        );
        return;
      }

      setShareUrl(`${window.location.origin}/s/${payload.id}`);
    } catch {
      setShareError("Network error while saving call sheet. Please try again.");
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setShareError("Could not copy to clipboard.");
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || !canNativeShare) return;
    try {
      await navigator.share({
        title: "Call Sheet",
        url: shareUrl,
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
    }
  };

  const handlePrint = () => {
    if (!canExport) return;
    window.print();
  };

  return (
    <div className="min-h-dvh bg-bg text-text lg:flex lg:h-dvh lg:overflow-hidden print-reset">
      {/* Dimmed backdrop for mobile bottom sheet */}
      {isEditorOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsEditorOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden print:hidden"
        />
      )}

      {/* Single Editor instance: bottom sheet below 1024px, left panel at 1024px+ */}
      <aside
        aria-label="Call sheet editor"
        className={`fixed inset-x-0 bottom-0 z-50 h-[65dvh] rounded-t-[16px] border-t border-hairline bg-surface shadow-[var(--shadow-sheet)] overflow-hidden transition-transform duration-200 ease-out lg:static lg:z-auto lg:h-dvh lg:w-[clamp(360px,31vw,500px)] lg:shrink-0 lg:rounded-none lg:border-t-0 lg:border-r lg:border-hairline lg:bg-bg lg:shadow-none lg:translate-y-0 lg:visible lg:pointer-events-auto print:hidden ${
          isEditorOpen
            ? "translate-y-0 visible pointer-events-auto"
            : "translate-y-full invisible pointer-events-none"
        }`}
      >
        <Editor
          key={`${isClient ? "client" : "server"}-${editorVersion}`}
          draft={editorBaseDraft}
          onLiveChange={handleLiveChange}
          onSaveDraft={handleSaveDraft}
          showSavedBadge={showSavedBadge}
          onClose={() => setIsEditorOpen(false)}
        />
      </aside>

      {/* Main / Right preview column */}
      <main className="flex-1 min-w-0 overflow-x-hidden lg:h-dvh lg:overflow-y-auto p-4 pb-24 lg:p-8 lg:pb-8 print-reset">
        <div className="mx-auto w-full max-w-[794px] print-reset">
          {/* Action bar: top bar on mobile, top-right of sheet on desktop */}
          <div className="mb-4 flex flex-wrap items-center justify-end gap-3 print:hidden">
            <button
              type="button"
              onClick={() => setIsAiModalOpen(true)}
              className="inline-flex items-center justify-center rounded-full border border-hairline-input bg-transparent px-3 py-2 text-xs font-medium leading-[1.4] text-text transition-colors hover:border-text/60 focus:outline-none cursor-pointer lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[14px] lg:leading-[1.5]"
            >
              AI Fill
            </button>
            <button
              type="button"
              onClick={handleShareLink}
              disabled={!canExport || isSharing}
              className="inline-flex items-center justify-center rounded-full bg-primary px-4 py-2 text-xs font-medium leading-[1.4] text-text transition-colors active:bg-primary-press focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[16px] lg:leading-[1.5]"
            >
              {isSharing ? "Sharing..." : "Share link"}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!canExport}
              className="inline-flex items-center justify-center rounded-full border border-hairline-input bg-transparent px-3 py-2 text-xs font-medium leading-[1.4] text-text transition-colors hover:border-text/60 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[14px] lg:leading-[1.5]"
            >
              Download PDF
            </button>
          </div>

          {shareError && (
            <div
              role="alert"
              className="mb-4 rounded-[8px] border border-sheet-accent/60 bg-surface p-3 text-[14px] text-text print:hidden"
            >
              {shareError}
            </div>
          )}

          {shareUrl && (
            <div
              role="status"
              className="mb-4 flex flex-col gap-3 rounded-[8px] border border-hairline bg-surface p-3 sm:flex-row sm:items-center sm:justify-between print:hidden"
            >
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 break-all text-[14px] text-text underline underline-offset-2 hover:text-text-mute"
              >
                {shareUrl}
              </a>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center rounded-full border border-hairline-input bg-transparent px-3 py-2 text-xs font-medium text-text hover:border-text/60 focus:outline-none cursor-pointer lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[14px]"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
                {canNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex items-center justify-center rounded-full border border-hairline-input bg-transparent px-3 py-2 text-xs font-medium text-text hover:border-text/60 focus:outline-none cursor-pointer lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[14px]"
                  >
                    Share
                  </button>
                )}
              </div>
            </div>
          )}

          <CallSheet sheet={displayedSheet} />
        </div>
      </main>

      {/* Fixed bottom-centre button on phones (<1024px) */}
      <div className="fixed inset-x-0 bottom-7 z-30 flex justify-center pointer-events-none lg:hidden print:hidden">
        <button
          type="button"
          onClick={() => setIsEditorOpen(true)}
          className="pointer-events-auto inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-xs font-medium leading-[1.4] text-text shadow-[var(--shadow-sheet)] transition-colors active:bg-primary-press focus:outline-none cursor-pointer"
        >
          {hasData ? "Edit" : "Create call sheet"}
        </button>
      </div>
      <AiFillModal
        open={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onApply={handleAiApply}
      />
    </div>
  );
}
