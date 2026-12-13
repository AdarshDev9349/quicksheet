import { NextResponse } from "next/server";
import { extractPhotonSuggestions, type PhotonFeature } from "@/lib/places";

const PHOTON_ENDPOINT = "https://photon.komoot.io/api/";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";

  if (query.length < 2 || query.length > 120) {
    return NextResponse.json({ suggestions: [] });
  }

  try {
    const upstreamUrl = `${PHOTON_ENDPOINT}?q=${encodeURIComponent(query)}&limit=6&lang=en`;
    const response = await fetch(upstreamUrl, {
      headers: {
        Accept: "application/json",
        "User-Agent": "CallSheet/1.0",
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      return NextResponse.json({ suggestions: [] });
    }

    const data = (await response.json()) as { features?: PhotonFeature[] };
    const features = Array.isArray(data.features) ? data.features : [];
    const suggestions = extractPhotonSuggestions(features, 5);

    return NextResponse.json({ suggestions });
  } catch {
    return NextResponse.json({ suggestions: [] });
  }
}
