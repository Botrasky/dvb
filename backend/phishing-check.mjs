import { lookupVirusTotal, normalizeLookupUrl } from "./virustotal.mjs";
import { lookupGoogleSafeBrowsing } from "./google-safe-browsing.mjs";
import { reputationVerdict } from "./reputation-verdict.mjs";

const MAX_BODY_LENGTH = 16_384;
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60_000;
const rateBuckets = new Map();

function clientKey(request) {
  // Vercel supplies the forwarded client address for serverless requests.
  // This is intentionally a small, dependency-free fallback; a distributed
  // edge rule or shared store is needed when limits must span instances.
  const forwarded =
    request.headers.get("x-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    "";
  return forwarded.split(",", 1)[0].trim() || "unknown";
}

function rateLimit(request) {
  const now = Date.now();
  const key = clientKey(request);
  const bucket = rateBuckets.get(key) || [];
  const recent = bucket.filter((timestamp) => now - timestamp < RATE_WINDOW_MS);
  recent.push(now);
  rateBuckets.set(key, recent);
  if (rateBuckets.size > 1000) {
    for (const [entryKey, timestamps] of rateBuckets) {
      if (!timestamps.some((timestamp) => now - timestamp < RATE_WINDOW_MS)) {
        rateBuckets.delete(entryKey);
      }
    }
  }
  const oldest = recent[0] || now;
  return {
    allowed: recent.length <= RATE_LIMIT,
    remaining: Math.max(0, RATE_LIMIT - recent.length),
    retryAfter: Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000)),
  };
}

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      allow: "POST",
      ...extraHeaders,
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

  const limit = rateLimit(request);
  if (!limit.allowed) {
    return json(
      { error: "Too many scans. Try again shortly." },
      429,
      {
        "retry-after": String(limit.retryAfter),
        "x-ratelimit-limit": String(RATE_LIMIT),
        "x-ratelimit-remaining": "0",
      },
    );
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
