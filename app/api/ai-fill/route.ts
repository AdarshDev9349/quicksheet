import { NextResponse } from "next/server";
import {
  buildAiExtractPrompt,
  parseAiExtractedCallSheet,
} from "@/lib/ai-fill";

const MAX_INPUT_CHARS = 15_000;

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const apiUrl = process.env.GEMINI_API_URL?.trim();

  if (!apiKey || !apiUrl) {
    return NextResponse.json(
      { error: "AI helper is not configured on the server." },
      { status: 503 },
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(apiUrl);
  } catch {
    return NextResponse.json(
      { error: "AI endpoint URL is invalid." },
      { status: 500 },
    );
  }

  if (parsedUrl.protocol !== "https:") {
    return NextResponse.json(
      { error: "AI endpoint URL must use HTTPS." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request." },
      { status: 400 },
    );
  }

  const text =
    typeof body === "object" &&
    body !== null &&
    "text" in body &&
    typeof (body as { text: unknown }).text === "string"
      ? (body as { text: string }).text.trim()
      : "";

  if (!text) {
    return NextResponse.json(
      { error: "Please paste some call sheet text first." },
      { status: 400 },
    );
  }

  if (text.length > MAX_INPUT_CHARS) {
    return NextResponse.json(
      { error: "Input text exceeds 15,000 characters." },
      { status: 413 },
    );
  }

  try {
    const geminiResponse = await fetch(parsedUrl.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: buildAiExtractPrompt(text) }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      }),
      signal: AbortSignal.timeout(45_000),
    });

    if (!geminiResponse.ok) {
      return NextResponse.json(
        { error: "AI service could not process that text. Please try again." },
        { status: 502 },
      );
    }

    const geminiJson = (await geminiResponse.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawOutput =
      geminiJson.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("") ?? "";

    const extracted = parseAiExtractedCallSheet(rawOutput);
    if (!extracted) {
      return NextResponse.json(
        { error: "Could not read structured data from that text." },
        { status: 422 },
      );
    }

    return NextResponse.json(extracted);
  } catch {
    return NextResponse.json(
      { error: "Request to AI service timed out or failed." },
      { status: 502 },
    );
  }
}
