export type PhotonFeature = {
  properties?: {
    name?: string;
    street?: string;
    locality?: string;
    district?: string;
    city?: string;
    state?: string;
    country?: string;
  };
};

export function formatPhotonFeature(feature: PhotonFeature): string | null {
  const props = feature.properties;
  if (!props) return null;

  const candidates = [
    props.name,
    props.street,
    props.locality ?? props.district,
    props.city,
    props.state,
    props.country,
  ];

  const parts: string[] = [];
  const seen = new Set<string>();

  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(trimmed);
  }

  return parts.length > 0 ? parts.join(", ") : null;
}

export function extractPhotonSuggestions(
  features: readonly PhotonFeature[],
  limit = 5,
): string[] {
  const results: string[] = [];
  const seen = new Set<string>();

  for (const feature of features) {
    const label = formatPhotonFeature(feature);
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(label);
    if (results.length >= limit) break;
  }

  return results;
}
