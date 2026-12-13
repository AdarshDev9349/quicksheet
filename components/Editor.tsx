"use client";

import { useEffect, useState } from "react";
import { DatePicker } from "@/components/DatePicker";
import { LocationInput } from "@/components/LocationInput";
import { TimePicker } from "@/components/TimePicker";
import {
  isValidDate,
  isValidTime,
  sortByTime,
} from "@/lib/callsheet-fields";
import type { CallSheet, CastMember, Scene } from "@/lib/callsheet-fields";

type SectionId = "shoot-day" | "scenes" | "cast" | null;
type MobileStep = "menu" | "shoot-day" | "scenes" | "cast";

type EditorProps = {
  draft: CallSheet;
  onLiveChange: (nextLive: CallSheet) => void;
  onSaveDraft: (nextSaved: CallSheet) => void;
  showSavedBadge: boolean;
  onClose?: () => void;
};

function createItemId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`w-5 h-5 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute transition-transform duration-200 ${
        open ? "rotate-180" : ""
      }`}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

const inputClassName =
  "w-full rounded-[6px] border border-hairline-input bg-surface px-3 py-2.5 text-sm leading-[1.4] text-text placeholder:text-text-mute focus:border-focus focus:outline-none lg:min-h-10 lg:px-[12px] lg:py-[8px] lg:text-[16px] lg:leading-[1.5]";

const labelClassName = "block text-xs lg:text-[13px] font-medium text-text-mute mb-1";

const primaryButtonClassName =
  "inline-flex items-center justify-center rounded-full bg-primary px-4 py-2.5 text-xs font-medium leading-[1.4] text-text transition-colors active:bg-primary-press focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[16px] lg:leading-[1.5]";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-full border border-hairline-input bg-transparent px-3 py-2 text-xs font-medium leading-[1.4] text-text transition-colors hover:border-text/60 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer lg:min-h-11 lg:px-[16px] lg:py-[8px] lg:text-[14px] lg:leading-[1.5]";

const LOCATION_PARTS_KEY = "callsheet:location-parts:v1";

function combineLocation(property: string, area: string): string {
  const p = property.trim();
  const a = area.trim();
  if (p && a) return `${p}, ${a}`;
  return p || a;
}

function readInitialLocationParts(location: string): {
  property: string;
  area: string;
} {
  if (!location || typeof window === "undefined") {
    return { property: "", area: location };
  }
  try {
    const raw = localStorage.getItem(LOCATION_PARTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        combined?: string;
        property?: string;
        area?: string;
      };
      if (parsed.combined === location) {
        return { property: parsed.property ?? "", area: parsed.area ?? "" };
      }
    }
  } catch {
    // Ignore malformed storage
  }
  return { property: "", area: location };
}

export function Editor({
  draft,
  onLiveChange,
  onSaveDraft,
  showSavedBadge,
  onClose,
}: EditorProps) {
  const [openSection, setOpenSection] = useState<SectionId>("shoot-day");
  const [mobileStep, setMobileStep] = useState<MobileStep>("menu");

  // Shoot day form state
  const [initialLocationParts] = useState(() =>
    readInitialLocationParts(draft.location),
  );
  const [date, setDate] = useState(draft.date);
  const [locationProperty, setLocationProperty] = useState(
    initialLocationParts.property,
  );
  const [locationArea, setLocationArea] = useState(initialLocationParts.area);
  const [callTime, setCallTime] = useState(draft.callTime);
  const [shootDayError, setShootDayError] = useState<string | null>(null);

  const location = combineLocation(locationProperty, locationArea);

  // Scene form state
  const [sceneFormOpen, setSceneFormOpen] = useState(false);
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [sceneNumber, setSceneNumber] = useState("");
  const [sceneDescription, setSceneDescription] = useState("");
  const [sceneTime, setSceneTime] = useState("");
  const [sceneError, setSceneError] = useState<string | null>(null);
  const [confirmDeleteSceneId, setConfirmDeleteSceneId] = useState<
    string | null
  >(null);

  // Cast form state
  const [castFormOpen, setCastFormOpen] = useState(false);
  const [editingCastId, setEditingCastId] = useState<string | null>(null);
  const [castName, setCastName] = useState("");
  const [castCharacter, setCastCharacter] = useState("");
  const [castTime, setCastTime] = useState("");
  const [castError, setCastError] = useState<string | null>(null);
  const [confirmDeleteCastId, setConfirmDeleteCastId] = useState<
    string | null
  >(null);

  // Live preview: reflect every typed character immediately without persisting until Save
  useEffect(() => {
    let nextScenes = draft.scenes;
    if (sceneFormOpen) {
      const hasAnySceneInput =
        sceneNumber.trim().length > 0 ||
        sceneDescription.trim().length > 0 ||
        sceneTime.trim().length > 0;

      if (editingSceneId) {
        nextScenes = draft.scenes.map((s) =>
          s.id === editingSceneId
            ? {
                ...s,
                number: sceneNumber,
                description: sceneDescription,
                time: sceneTime,
              }
            : s,
        );
      } else if (hasAnySceneInput) {
        nextScenes = [
          ...draft.scenes,
          {
            id: "__live_scene__",
            number: sceneNumber,
            description: sceneDescription,
            time: sceneTime,
          },
        ];
      }
    }

    let nextCast = draft.cast;
    if (castFormOpen) {
      const hasAnyCastInput =
        castName.trim().length > 0 ||
        castCharacter.trim().length > 0 ||
        castTime.trim().length > 0;

      if (editingCastId) {
        nextCast = draft.cast.map((c) =>
          c.id === editingCastId
            ? {
                ...c,
                name: castName,
                character: castCharacter,
                time: castTime,
              }
            : c,
        );
      } else if (hasAnyCastInput) {
        nextCast = [
          ...draft.cast,
          {
            id: "__live_cast__",
            name: castName,
            character: castCharacter,
            time: castTime,
          },
        ];
      }
    }

    onLiveChange({
      date,
      location,
      callTime,
      scenes: nextScenes,
      cast: nextCast,
    });
  }, [
    draft,
    date,
    location,
    callTime,
    sceneFormOpen,
    editingSceneId,
    sceneNumber,
    sceneDescription,
    sceneTime,
    castFormOpen,
    editingCastId,
    castName,
    castCharacter,
    castTime,
    onLiveChange,
  ]);

  const toggleSection = (section: Exclude<SectionId, null>) => {
    setOpenSection((prev) => (prev === section ? null : section));
  };

  const handleSaveShootDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidDate(date)) {
      setShootDayError("Please enter a valid shooting date.");
      return;
    }
    const trimmedProperty = locationProperty.trim();
    const trimmedArea = locationArea.trim();
    const trimmedLocation = combineLocation(trimmedProperty, trimmedArea);

    if (!trimmedLocation) {
      setShootDayError("Please enter a location or area.");
      return;
    }
    if (!isValidTime(callTime)) {
      setShootDayError("Please enter a valid general call time.");
      return;
    }

    setLocationProperty(trimmedProperty);
    setLocationArea(trimmedArea);
    setShootDayError(null);

    try {
      localStorage.setItem(
        LOCATION_PARTS_KEY,
        JSON.stringify({
          combined: trimmedLocation,
          property: trimmedProperty,
          area: trimmedArea,
        }),
      );
    } catch {
      // Ignore storage errors
    }

    onSaveDraft({
      ...draft,
      date,
      location: trimmedLocation,
      callTime,
    });
  };

  const openAddScene = () => {
    setEditingSceneId(null);
    setSceneNumber("");
    setSceneDescription("");
    setSceneTime("");
    setSceneError(null);
    setConfirmDeleteSceneId(null);
    setSceneFormOpen(true);
  };

  const openEditScene = (scene: Scene) => {
    setEditingSceneId(scene.id);
    setSceneNumber(scene.number);
    setSceneDescription(scene.description);
    setSceneTime(scene.time);
    setSceneError(null);
    setConfirmDeleteSceneId(null);
    setSceneFormOpen(true);
  };

  const closeSceneForm = () => {
    setSceneFormOpen(false);
    setEditingSceneId(null);
    setSceneNumber("");
    setSceneDescription("");
    setSceneTime("");
    setSceneError(null);
  };

  const handleSaveScene = (e: React.FormEvent) => {
    e.preventDefault();
    const num = sceneNumber.trim();
    const desc = sceneDescription.trim();
    if (!num) {
      setSceneError("Please enter a scene number.");
      return;
    }
    if (!desc) {
      setSceneError("Please enter a scene description.");
      return;
    }
    if (!isValidTime(sceneTime)) {
      setSceneError("Please enter a valid scene time.");
      return;
    }
    setSceneError(null);

    const nextScenes = editingSceneId
      ? draft.scenes.map((s) =>
          s.id === editingSceneId
            ? { ...s, number: num, description: desc, time: sceneTime }
            : s,
        )
      : [
          ...draft.scenes,
          { id: createItemId(), number: num, description: desc, time: sceneTime },
        ];

    onSaveDraft({ ...draft, scenes: nextScenes });
    closeSceneForm();
  };

  const handleDeleteScene = (id: string) => {
    onSaveDraft({
      ...draft,
      scenes: draft.scenes.filter((s) => s.id !== id),
    });
    setConfirmDeleteSceneId(null);
  };

  const openAddCast = () => {
    setEditingCastId(null);
    setCastName("");
    setCastCharacter("");
    setCastTime("");
    setCastError(null);
    setConfirmDeleteCastId(null);
    setCastFormOpen(true);
  };

  const openEditCast = (member: CastMember) => {
    setEditingCastId(member.id);
    setCastName(member.name);
    setCastCharacter(member.character);
    setCastTime(member.time);
    setCastError(null);
    setConfirmDeleteCastId(null);
    setCastFormOpen(true);
  };

  const closeCastForm = () => {
    setCastFormOpen(false);
    setEditingCastId(null);
    setCastName("");
    setCastCharacter("");
    setCastTime("");
    setCastError(null);
  };

  const handleSaveCast = (e: React.FormEvent) => {
    e.preventDefault();
    const name = castName.trim();
    const character = castCharacter.trim();
    if (!name) {
      setCastError("Please enter an actor name.");
      return;
    }
    if (!character) {
      setCastError("Please enter a character name.");
      return;
    }
    if (!isValidTime(castTime)) {
      setCastError("Please enter a valid call time.");
      return;
    }
    setCastError(null);

    const nextCast = editingCastId
      ? draft.cast.map((c) =>
          c.id === editingCastId
            ? { ...c, name, character, time: castTime }
            : c,
        )
      : [
          ...draft.cast,
          { id: createItemId(), name, character, time: castTime },
        ];

    onSaveDraft({ ...draft, cast: nextCast });
    closeCastForm();
  };

  const handleDeleteCast = (id: string) => {
    onSaveDraft({
      ...draft,
      cast: draft.cast.filter((c) => c.id !== id),
    });
    setConfirmDeleteCastId(null);
  };

  const sortedScenes = sortByTime(draft.scenes);
  const sortedCast = sortByTime(draft.cast);

  const openMobileStep = (step: Exclude<MobileStep, "menu">) => {
    setMobileStep(step);
    if (step === "scenes" && draft.scenes.length === 0 && !sceneFormOpen) {
      openAddScene();
    }
    if (step === "cast" && draft.cast.length === 0 && !castFormOpen) {
      openAddCast();
    }
  };

  const mobileStepTitle =
    mobileStep === "shoot-day"
      ? "Shoot day"
      : mobileStep === "scenes"
        ? "Scenes"
        : mobileStep === "cast"
          ? "Cast"
          : "Editor";

  return (
    <div className="flex h-full flex-col bg-surface lg:bg-bg">
      <header className="shrink-0 border-b border-hairline px-4 py-3 lg:px-6 lg:py-4 flex items-center justify-between gap-3">
        {/* Mobile header (<1024px) */}
        <div className="flex items-center gap-2 min-w-0 lg:hidden">
          {mobileStep !== "menu" && (
            <button
              type="button"
              onClick={() => setMobileStep("menu")}
              className="inline-flex items-center gap-1 -ml-1.5 px-2 py-1.5 rounded-full text-xs font-medium text-text-mute hover:text-text focus:outline-none cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="w-3.5 h-3.5 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
              Back
            </button>
          )}
          <h2 className="font-heading text-[18px] font-medium leading-[1.2] text-text truncate">
            {mobileStepTitle}
          </h2>
          {showSavedBadge && (
            <span className="inline-flex shrink-0 items-center rounded-full border border-hairline-input bg-surface px-2 py-1 text-[11px] font-medium leading-none text-text">
              Saved
            </span>
          )}
        </div>

        {/* Desktop header (>=1024px) */}
        <div className="hidden lg:block">
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-[24px] font-medium leading-[1.2] text-text">
              Editor
            </h2>
            {showSavedBadge && (
              <span className="inline-flex items-center rounded-full border border-hairline-input bg-surface px-2 py-1 text-[11px] font-medium leading-none text-text">
                Saved
              </span>
            )}
          </div>
          <p className="mt-1 text-[13px] text-text-mute">Live preview</p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm text-text-mute hover:text-text focus:outline-none lg:hidden cursor-pointer"
          >
            ✕
          </button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto p-4 lg:p-6">
        <div className="flex flex-col gap-[12px]">
          {/* Mobile menu (<1024px) */}
          <div
            className={
              mobileStep === "menu"
                ? "flex flex-col gap-[12px] lg:hidden"
                : "hidden"
            }
          >
            <button
              type="button"
              onClick={() => openMobileStep("shoot-day")}
              className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-hairline bg-bg px-3.5 py-3 text-left hover:border-hairline-input focus:outline-none cursor-pointer"
            >
              <span className="flex items-center gap-3 min-w-0">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="w-4 h-4 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
                >
                  <rect x="3" y="5" width="18" height="16" rx="1" />
                  <path d="M3 10h18M8 2v5M16 2v5" />
                </svg>
                <span className="min-w-0">
                  <span className="block font-heading text-sm font-medium leading-[1.4] text-text">
                    Enter shoot day, date, time &amp; location
                  </span>
                  {draft.date && draft.location && (
                    <span className="mt-0.5 block text-xs text-text-mute truncate">
                      {draft.date} · {draft.location}
                    </span>
                  )}
                </span>
              </span>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="w-4 h-4 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => openMobileStep("scenes")}
              className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-hairline bg-bg px-3.5 py-3 text-left hover:border-hairline-input focus:outline-none cursor-pointer"
            >
              <span className="flex items-center gap-3 min-w-0">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="w-4 h-4 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
                >
                  <path d="M3 10h18v11H3zM3 10l-1-4 17-4 1 4zM8 5l3 3M13 4l3 3" />
                </svg>
                <span className="min-w-0">
                  <span className="block font-heading text-sm font-medium leading-[1.4] text-text">
                    Enter scenes, description &amp; time
                  </span>
                  {draft.scenes.length > 0 && (
                    <span className="mt-0.5 block text-xs text-text-mute">
                      {draft.scenes.length}{" "}
                      {draft.scenes.length === 1 ? "scene" : "scenes"} added
                    </span>
                  )}
                </span>
              </span>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="w-4 h-4 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => openMobileStep("cast")}
              className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-hairline bg-bg px-3.5 py-3 text-left hover:border-hairline-input focus:outline-none cursor-pointer"
            >
              <span className="flex items-center gap-3 min-w-0">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="w-4 h-4 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
                >
                  <circle cx="9" cy="8" r="4" />
                  <path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M18 15c3 .5 4 3 4 6" />
                </svg>
                <span className="min-w-0">
                  <span className="block font-heading text-sm font-medium leading-[1.4] text-text">
                    Enter actors, character &amp; call time
                  </span>
                  {draft.cast.length > 0 && (
                    <span className="mt-0.5 block text-xs text-text-mute">
                      {draft.cast.length}{" "}
                      {draft.cast.length === 1 ? "actor" : "actors"} added
                    </span>
                  )}
                </span>
              </span>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="w-4 h-4 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>

          {/* Shoot day card */}
          <section
            className={`${
              mobileStep === "shoot-day" ? "block" : "hidden"
            } lg:block rounded-[12px] border border-hairline bg-surface`}
          >
            <button
              type="button"
              onClick={() => toggleSection("shoot-day")}
              aria-expanded={openSection === "shoot-day"}
              className="hidden lg:flex w-full min-h-11 items-center justify-between gap-3 p-4 lg:p-6 text-left focus:outline-none rounded-[12px] cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="w-5 h-5 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
                >
                  <rect x="3" y="5" width="18" height="16" rx="1" />
                  <path d="M3 10h18M8 2v5M16 2v5" />
                </svg>
                <span className="font-heading text-[16px] font-medium leading-[1.75] text-text">
                  Shoot day
                </span>
              </span>
              <Chevron open={openSection === "shoot-day"} />
            </button>

            <form
              onSubmit={handleSaveShootDay}
              noValidate
              className={`${
                mobileStep === "shoot-day" ? "flex pt-4" : "hidden"
              } ${
                openSection === "shoot-day" ? "lg:flex lg:pt-0" : "lg:hidden"
              } flex-col gap-3 px-4 pb-4 lg:px-6 lg:pb-6`}
            >
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="shoot-date" className={labelClassName}>
                      Shooting date
                    </label>
                    <DatePicker
                      id="shoot-date"
                      value={date}
                      onChange={setDate}
                    />
                  </div>

                  <div>
                    <label htmlFor="shoot-call-time" className={labelClassName}>
                      General call time
                    </label>
                    <TimePicker
                      id="shoot-call-time"
                      value={callTime}
                      onChange={setCallTime}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="shoot-property" className={labelClassName}>
                    Flat / Building / Landmark{" "}
                    <span className="text-text-mute/70">(optional)</span>
                  </label>
                  <input
                    id="shoot-property"
                    type="text"
                    value={locationProperty}
                    onChange={(e) => setLocationProperty(e.target.value)}
                    placeholder="Flat 402, Sea View Apartments"
                    className={inputClassName}
                  />
                </div>

                <div>
                  <label htmlFor="shoot-area" className={labelClassName}>
                    Area / City
                  </label>
                  <LocationInput
                    id="shoot-area"
                    value={locationArea}
                    onChange={setLocationArea}
                    placeholder="Search area or city (e.g. Kochi, Kerala)"
                    required={!locationProperty.trim()}
                    className={inputClassName}
                  />
                </div>

                {shootDayError && (
                  <p
                    role="alert"
                    className="rounded-[8px] border border-sheet-accent/60 bg-bg px-3 py-2 text-[13px] text-text"
                  >
                    {shootDayError}
                  </p>
                )}

                <div className="pt-1">
                  <button type="submit" className={primaryButtonClassName}>
                    Save
                  </button>
                </div>
            </form>
          </section>

          {/* Scenes card */}
          <section
            className={`${
              mobileStep === "scenes" ? "block" : "hidden"
            } lg:block rounded-[12px] border border-hairline bg-surface`}
          >
            <button
              type="button"
              onClick={() => toggleSection("scenes")}
              aria-expanded={openSection === "scenes"}
              className="hidden lg:flex w-full min-h-11 items-center justify-between gap-3 p-4 lg:p-6 text-left focus:outline-none rounded-[12px] cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="w-5 h-5 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
                >
                  <path d="M3 10h18v11H3zM3 10l-1-4 17-4 1 4zM8 5l3 3M13 4l3 3" />
                </svg>
                <span className="font-heading text-[16px] font-medium leading-[1.75] text-text">
                  Scenes
                </span>
              </span>
              <Chevron open={openSection === "scenes"} />
            </button>

            <div
              className={`${
                mobileStep === "scenes" ? "flex pt-4" : "hidden"
              } ${
                openSection === "scenes" ? "lg:flex lg:pt-0" : "lg:hidden"
              } flex-col gap-3 px-4 pb-4 lg:px-6 lg:pb-6`}
            >
                {sortedScenes.length > 0 && (
                  <ul className="flex flex-col gap-1.5">
                    {sortedScenes.map((scene) => (
                      <li
                        key={scene.id}
                        className="flex items-center justify-between gap-2 rounded-[8px] border border-hairline bg-bg px-3 py-2"
                      >
                        <span className="min-w-0 truncate text-sm font-medium text-text">
                          Scene {scene.number}
                          {!isValidTime(scene.time) && (
                            <span className="ml-1.5 text-xs font-normal text-text-mute">
                              · Needs time
                            </span>
                          )}
                        </span>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditScene(scene)}
                            className="px-2 py-1 text-xs font-medium text-text hover:text-text-mute focus:outline-none rounded-[6px] cursor-pointer"
                          >
                            Edit
                          </button>

                          {confirmDeleteSceneId === scene.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeleteScene(scene.id)}
                                className="px-2 py-1 text-xs font-medium text-sheet-accent hover:underline focus:outline-none rounded-[6px] cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSceneId(null)}
                                className="px-2 py-1 text-xs font-medium text-text-mute hover:text-text focus:outline-none rounded-[6px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSceneId(scene.id)}
                              className="px-2 py-1 text-xs font-medium text-text-mute hover:text-sheet-accent focus:outline-none rounded-[6px] cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {sceneFormOpen ? (
                  <form
                    onSubmit={handleSaveScene}
                    noValidate
                    className="flex flex-col gap-3 rounded-[8px] border border-hairline bg-bg p-3"
                  >
                    <div>
                      <label htmlFor="scene-number" className={labelClassName}>
                        Scene no.
                      </label>
                      <input
                        id="scene-number"
                        type="text"
                        value={sceneNumber}
                        onChange={(e) => setSceneNumber(e.target.value)}
                        placeholder="12A"
                        required
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="scene-description"
                        className={labelClassName}
                      >
                        Description
                      </label>
                      <input
                        id="scene-description"
                        type="text"
                        value={sceneDescription}
                        onChange={(e) => setSceneDescription(e.target.value)}
                        placeholder="Conversation on the balcony (Day)"
                        required
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <label htmlFor="scene-time" className={labelClassName}>
                        Time
                      </label>
                      <TimePicker
                        id="scene-time"
                        value={sceneTime}
                        onChange={setSceneTime}
                      />
                    </div>

                    {sceneError && (
                      <p
                        role="alert"
                        className="rounded-[8px] border border-sheet-accent/60 bg-surface px-3 py-2 text-[13px] text-text"
                      >
                        {sceneError}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button type="submit" className={primaryButtonClassName}>
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={closeSceneForm}
                        className={secondaryButtonClassName}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div>
                    <button
                      type="button"
                      onClick={openAddScene}
                      className={secondaryButtonClassName}
                    >
                      Add scene
                    </button>
                  </div>
                )}
            </div>
          </section>

          {/* Cast card */}
          <section
            className={`${
              mobileStep === "cast" ? "block" : "hidden"
            } lg:block rounded-[12px] border border-hairline bg-surface`}
          >
            <button
              type="button"
              onClick={() => toggleSection("cast")}
              aria-expanded={openSection === "cast"}
              className="hidden lg:flex w-full min-h-11 items-center justify-between gap-3 p-4 lg:p-6 text-left focus:outline-none rounded-[12px] cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="w-5 h-5 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] text-text-mute"
                >
                  <circle cx="9" cy="8" r="4" />
                  <path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M18 15c3 .5 4 3 4 6" />
                </svg>
                <span className="font-heading text-[16px] font-medium leading-[1.75] text-text">
                  Cast
                </span>
              </span>
              <Chevron open={openSection === "cast"} />
            </button>

            <div
              className={`${
                mobileStep === "cast" ? "flex pt-4" : "hidden"
              } ${
                openSection === "cast" ? "lg:flex lg:pt-0" : "lg:hidden"
              } flex-col gap-3 px-4 pb-4 lg:px-6 lg:pb-6`}
            >
                {sortedCast.length > 0 && (
                  <ul className="flex flex-col gap-1.5">
                    {sortedCast.map((member) => (
                      <li
                        key={member.id}
                        className="flex items-center justify-between gap-2 rounded-[8px] border border-hairline bg-bg px-3 py-2"
                      >
                        <span className="min-w-0 truncate text-sm font-medium text-text">
                          {member.name}
                          {(!isValidTime(member.time) || !member.character.trim()) && (
                            <span className="ml-1.5 text-xs font-normal text-text-mute">
                              · Incomplete
                            </span>
                          )}
                        </span>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditCast(member)}
                            className="px-2 py-1 text-xs font-medium text-text hover:text-text-mute focus:outline-none rounded-[6px] cursor-pointer"
                          >
                            Edit
                          </button>

                          {confirmDeleteCastId === member.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeleteCast(member.id)}
                                className="px-2 py-1 text-xs font-medium text-sheet-accent hover:underline focus:outline-none rounded-[6px] cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCastId(null)}
                                className="px-2 py-1 text-xs font-medium text-text-mute hover:text-text focus:outline-none rounded-[6px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCastId(member.id)}
                              className="px-2 py-1 text-xs font-medium text-text-mute hover:text-sheet-accent focus:outline-none rounded-[6px] cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {castFormOpen ? (
                  <form
                    onSubmit={handleSaveCast}
                    noValidate
                    className="flex flex-col gap-3 rounded-[8px] border border-hairline bg-bg p-3"
                  >
                    <div>
                      <label htmlFor="cast-name" className={labelClassName}>
                        Actor name
                      </label>
                      <input
                        id="cast-name"
                        type="text"
                        value={castName}
                        onChange={(e) => setCastName(e.target.value)}
                        placeholder="Rohit Verma"
                        required
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cast-character"
                        className={labelClassName}
                      >
                        Character
                      </label>
                      <input
                        id="cast-character"
                        type="text"
                        value={castCharacter}
                        onChange={(e) => setCastCharacter(e.target.value)}
                        placeholder="Aarav"
                        required
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <label htmlFor="cast-time" className={labelClassName}>
                        Call time
                      </label>
                      <TimePicker
                        id="cast-time"
                        value={castTime}
                        onChange={setCastTime}
                      />
                    </div>

                    {castError && (
                      <p
                        role="alert"
                        className="rounded-[8px] border border-sheet-accent/60 bg-surface px-3 py-2 text-[13px] text-text"
                      >
                        {castError}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button type="submit" className={primaryButtonClassName}>
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={closeCastForm}
                        className={secondaryButtonClassName}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div>
                    <button
                      type="button"
                      onClick={openAddCast}
                      className={secondaryButtonClassName}
                    >
                      Add actor
                    </button>
                  </div>
                )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
