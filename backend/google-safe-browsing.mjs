import { normalizeLookupUrl } from "./virustotal.mjs";

const API_URL = "https://safebrowsing.googleapis.com/v4/threatMatches:find";
const THREAT_TYPES = ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"];

/** Query Google's non-commercial Safe Browsing Lookup API without visiting the URL. */
export async function lookupGoogleSafeBrowsing(
  value,
  {
    apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY,
    fetchImpl = globalThis.fetch,
    now = () => new Date(),
  } = {},
) {
  const url = normalizeLookupUrl(value);
  const checkedAt = now().toISOString();
  const unavailable = (reason) => ({
    provider: "Google Safe Browsing",
    status: "unavailable",
    reason,
    checkedAt,
  });
  if (!apiKey) return unavailable("not_configured");

  let response;
  try {
    const endpoint = new URL(API_URL);
    endpoint.searchParams.set("key", apiKey);
    response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
      },
      redirect: "error",
      body: JSON.stringify({
        client: { clientId: "zeus-portfolio", clientVersion: "1.0" },
        threatInfo: {
          threatTypes: THREAT_TYPES,
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: [{ url }],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return unavailable("network_error");
  }
  if (response.status === 429) return unavailable("rate_limited");
  if (!response.ok) return unavailable("provider_error");

  try {
    const payload = await response.json();
    const matches = Array.isArray(payload?.matches) ? payload.matches : [];
    return {
      provider: "Google Safe Browsing",
      status: matches.length ? "found" : "no_match",
      threatTypes: [
        ...new Set(matches.map((match) => match.threatType).filter(Boolean)),
      ],
      checkedAt,
    };
  } catch {
    return unavailable("invalid_response");
  }
}
