import { isValidDate, isValidTime } from "@/lib/callsheet-fields";

export type AiExtractedScene = {
  number: string;
  description: string;
  time: string; // "HH:MM" or ""
};

export type AiExtractedCast = {
  name: string;
  character: string;
  time: string; // "HH:MM" or ""
};

export type AiExtractedCallSheet = {
  date: string; // "YYYY-MM-DD" or ""
  location: string;
  callTime: string; // "HH:MM" or ""
  scenes: AiExtractedScene[];
  cast: AiExtractedCast[];
};

export function buildAiExtractPrompt(rawText: string): string {
  return `You extract film call sheet data from plain text into strict JSON.
Return ONLY a JSON object with this exact shape:
{
  "date": "YYYY-MM-DD or empty string",
  "location": "string or empty string",
  "callTime": "HH:MM in 24-hour format or empty string",
  "scenes": [
    { "number": "string", "description": "string", "time": "HH:MM in 24-hour format or empty string" }
  ],
  "cast": [
    { "name": "string", "character": "string", "time": "HH:MM in 24-hour format or empty string" }
  ]
}

Rules:
- Extract ONLY information explicitly present in the text. Do NOT invent dates, locations, cast, or times.
- Convert any 12-hour times (like "7am", "2:30 PM") to 24-hour "HH:MM" (like "07:00", "14:30"). If no time is given, use "".
- Convert dates to "YYYY-MM-DD" only if a full date (day, month, year) is present; otherwise use "".
- If scene numbers are missing for listed scenes, assign "1", "2", ... in order.
- If a character name is missing for an actor, use "".

Plain text input:
"""
${rawText}
"""`;
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced ? fenced[1].trim() : trimmed;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parseAiExtractedCallSheet(
  rawModelText: string,
): AiExtractedCallSheet | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonFences(rawModelText));
  } catch {
    return null;
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return null;
  }

  const obj = parsed as Record<string, unknown>;
  const date = isValidDate(obj.date) ? obj.date : "";
  const location = asString(obj.location);
  const callTime = isValidTime(obj.callTime) ? obj.callTime : "";

  const scenes: AiExtractedScene[] = [];
  if (Array.isArray(obj.scenes)) {
    for (let i = 0; i < obj.scenes.length; i += 1) {
      const item = obj.scenes[i];
      if (typeof item !== "object" || item === null || Array.isArray(item)) {
        continue;
      }
      const record = item as Record<string, unknown>;
      const description = asString(record.description);
      const number = asString(record.number) || String(scenes.length + 1);
      const time = isValidTime(record.time) ? record.time : "";
      if (!description && !asString(record.number)) continue;
      scenes.push({
        number,
        description: description || `Scene ${number}`,
        time,
      });
    }
  }

  const cast: AiExtractedCast[] = [];
  if (Array.isArray(obj.cast)) {
    for (let i = 0; i < obj.cast.length; i += 1) {
      const item = obj.cast[i];
      if (typeof item !== "object" || item === null || Array.isArray(item)) {
        continue;
      }
      const record = item as Record<string, unknown>;
      const name = asString(record.name);
      if (!name) continue;
      const character = asString(record.character);
      const time = isValidTime(record.time) ? record.time : "";
      cast.push({ name, character, time });
    }
  }

  return { date, location, callTime, scenes, cast };
}
