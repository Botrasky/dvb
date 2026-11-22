import { lookupVirusTotal, normalizeLookupUrl } from "./virustotal.mjs";
import { lookupGoogleSafeBrowsing } from "./google-safe-browsing.mjs";
import { reputationVerdict } from "./reputation-verdict.mjs";

const MAX_BODY_LENGTH = 16_384;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      allow: "POST",
    },
  });
}

/** @typedef {(value: string) => Promise<Record<string, unknown>>} ProviderLookup */

/** @param {{ lookup?: ProviderLookup, lookupGoogle?: ProviderLookup | null, lookupHybrid?: ProviderLookup | null }} options */
export async function handlePhishingCheck(request, options = {}) {
  const {
    lookup = lookupVirusTotal,
    lookupGoogle = null,
    lookupHybrid = null,
  } = options;
  if (request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (origin !== new URL(request.url).origin) {
        return json({ error: "Cross-origin requests are not allowed." }, 403);
      }
    } catch {
      return json({ error: "Invalid request origin." }, 403);
    }
  }

  const contentType = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    return json({ error: "Send a JSON request." }, 415);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_LENGTH) {
    return json({ error: "Request body is too large." }, 413);
  }

  let body;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_LENGTH) {
      return json({ error: "Request body is too large." }, 413);
    }
    body = JSON.parse(text);
  } catch {
    return json({ error: "Send a valid JSON request." }, 400);
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    typeof body.url !== "string" ||
    body.consent !== true
  ) {
    return json(
      { error: "A URL and explicit provider sharing consent are required." },
      400,
    );
  }

  try {
    const validatedUrl = normalizeLookupUrl(body.url);
    const checkedAt = new Date().toISOString();
    const results = [lookup(validatedUrl)];
    if (lookupGoogle) results.push(lookupGoogle(validatedUrl));
    if (lookupHybrid) results.push(lookupHybrid(validatedUrl));
    const settled = await Promise.allSettled(results);
    const virusTotal =
      settled[0].status === "fulfilled"
        ? settled[0].value
        : {
            provider: "VirusTotal",
            status: "unavailable",
            reason: "provider_error",
            checkedAt,
          };
    if (!lookupGoogle) {
      return json({ ...virusTotal, verdict: reputationVerdict(virusTotal) });
    }
    const googleIndex = lookupGoogle ? 1 : -1;
    const hybridIndex = lookupHybrid ? (lookupGoogle ? 2 : 1) : -1;
    const google =
      googleIndex >= 0 && settled[googleIndex]?.status === "fulfilled"
        ? settled[googleIndex].value
        : {
            provider: "Google Safe Browsing",
            status: "unavailable",
            reason: "provider_error",
            checkedAt,
          };
    const hybrid =
      hybridIndex >= 0 && settled[hybridIndex]?.status === "fulfilled"
        ? settled[hybridIndex].value
        : {
            provider: "Hybrid Analysis",
            status: "unavailable",
            reason: "provider_error",
            checkedAt,
          };
    return json({
      ...virusTotal,
      google,
      hybrid,
      verdict: reputationVerdict(virusTotal, google, hybrid),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid URL.";
    return json({ error: message }, 400);
  }
}
