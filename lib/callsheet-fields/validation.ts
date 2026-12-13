import type { CallSheet, CastMember, Scene } from "./types";

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidTime(value: unknown): value is string {
  return typeof value === "string" && TIME_RE.test(value);
}

export function isValidDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

/**
 * Formats "HH:MM" (24-hour) as 12-hour time, e.g. "13:05" -> "1:05 PM".
 */
export function formatTime(time: string): string {
  if (!isValidTime(time)) return "";
  const [hStr, mStr] = time.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/**
 * Formats "YYYY-MM-DD" without timezone shifts.
 */
export function formatDate(date: string): string {
  if (!isValidDate(date)) return "";
  const [y, m, day] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Returns a new array sorted chronologically by "HH:MM" time string.
 */
export function sortByTime<T extends { time: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) =>
    a.time < b.time ? -1 : a.time > b.time ? 1 : 0,
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function validateScene(value: unknown, index: number): Scene | string {
  if (!isPlainObject(value)) return `Scene ${index + 1} must be an object.`;
  const id = nonEmptyString(value.id);
  const number = nonEmptyString(value.number);
  const description = nonEmptyString(value.description);
  if (!id) return `Scene ${index + 1} is missing an id.`;
  if (!number) return `Scene ${index + 1} is missing a scene number.`;
  if (!description) return `Scene ${index + 1} is missing a description.`;
  if (!isValidTime(value.time)) return `Scene ${index + 1} has an invalid time.`;
  return { id, number, description, time: value.time };
}

function validateCastMember(
  value: unknown,
  index: number,
): CastMember | string {
  if (!isPlainObject(value)) {
    return `Cast member ${index + 1} must be an object.`;
  }
  const id = nonEmptyString(value.id);
  const name = nonEmptyString(value.name);
  const character = nonEmptyString(value.character);
  if (!id) return `Cast member ${index + 1} is missing an id.`;
  if (!name) return `Cast member ${index + 1} is missing an actor name.`;
  if (!character) return `Cast member ${index + 1} is missing a character.`;
  if (!isValidTime(value.time)) {
    return `Cast member ${index + 1} has an invalid call time.`;
  }
  return { id, name, character, time: value.time };
}

export function validateCallSheet(
  input: unknown,
): { ok: true; data: CallSheet } | { ok: false; error: string } {
  if (!isPlainObject(input)) {
    return { ok: false, error: "Call sheet must be a JSON object." };
  }

  if (!isValidDate(input.date)) {
    return { ok: false, error: "Valid shooting date (YYYY-MM-DD) is required." };
  }

  const location = nonEmptyString(input.location);
  if (!location) {
    return { ok: false, error: "Location / Address is required." };
  }

  if (!isValidTime(input.callTime)) {
    return { ok: false, error: "Valid general call time (HH:MM) is required." };
  }

  if (!Array.isArray(input.scenes) || input.scenes.length === 0) {
    return { ok: false, error: "At least one scene is required." };
  }

  const scenes: Scene[] = [];
  for (let i = 0; i < input.scenes.length; i += 1) {
    const result = validateScene(input.scenes[i], i);
    if (typeof result === "string") return { ok: false, error: result };
    scenes.push(result);
  }

  if (!Array.isArray(input.cast) || input.cast.length === 0) {
    return { ok: false, error: "At least one actor is required." };
  }

  const cast: CastMember[] = [];
  for (let i = 0; i < input.cast.length; i += 1) {
    const result = validateCastMember(input.cast[i], i);
    if (typeof result === "string") return { ok: false, error: result };
    cast.push(result);
  }

  return {
    ok: true,
    data: {
      date: input.date,
      location,
      callTime: input.callTime,
      scenes,
      cast,
    },
  };
}

export function isCallSheetComplete(sheet: CallSheet): boolean {
  return validateCallSheet(sheet).ok;
}

export function hasCallSheetData(sheet: CallSheet): boolean {
  return (
    sheet.date.trim().length > 0 ||
    sheet.location.trim().length > 0 ||
    sheet.callTime.trim().length > 0 ||
    sheet.scenes.length > 0 ||
    sheet.cast.length > 0
  );
}

/**
 * Parses a potentially partial CallSheet draft stored in localStorage.
 */
export function parseDraftCallSheet(input: unknown): CallSheet | null {
  if (!isPlainObject(input)) return null;

  const date = isValidDate(input.date) ? input.date : "";
  const location = typeof input.location === "string" ? input.location : "";
  const callTime = isValidTime(input.callTime) ? input.callTime : "";

  const scenes: Scene[] = [];
  if (Array.isArray(input.scenes)) {
    for (let i = 0; i < input.scenes.length; i += 1) {
      const validated = validateScene(input.scenes[i], i);
      if (typeof validated !== "string") scenes.push(validated);
    }
  }

  const cast: CastMember[] = [];
  if (Array.isArray(input.cast)) {
    for (let i = 0; i < input.cast.length; i += 1) {
      const validated = validateCastMember(input.cast[i], i);
      if (typeof validated !== "string") cast.push(validated);
    }
  }

  return { date, location, callTime, scenes, cast };
}
