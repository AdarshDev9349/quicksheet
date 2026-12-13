import { randomBytes } from "node:crypto";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { validateCallSheet } from "@/lib/callsheet-fields";

const MAX_BODY_CHARS = 20_000;

export async function POST(request: Request) {
  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Unable to read request body." },
      { status: 400 },
    );
  }

  if (rawText.length === 0) {
    return NextResponse.json(
      { error: "Request body is required." },
      { status: 400 },
    );
  }

  if (rawText.length > MAX_BODY_CHARS) {
    return NextResponse.json(
      { error: "Call sheet exceeds 20,000 characters." },
      { status: 413 },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const validated = validateCallSheet(parsed);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const serialized = JSON.stringify(validated.data);
  if (serialized.length > MAX_BODY_CHARS) {
    return NextResponse.json(
      { error: "Call sheet exceeds 20,000 characters." },
      { status: 413 },
    );
  }

  const id = randomBytes(6).toString("hex");

  try {
    await put(`sheets/${id}.json`, serialized, {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to save call sheet." },
      { status: 500 },
    );
  }

  return NextResponse.json({ id }, { status: 201 });
}
