import { normalizeLookupUrl } from "./virustotal.mjs";

const API_URL = "https://hybrid-analysis.com/api/v2/search/terms";

/** Query Hybrid Analysis for public-domain sandbox evidence. */
export async function lookupHybridAnalysis(
  value,
  {
    apiKey = process.env.HYBRID_ANALYSIS_API_KEY,
    fetchImpl = globalThis.fetch,
    now = () => new Date(),
  } = {},
) {
  const url = normalizeLookupUrl(value);
  const checkedAt = now().toISOString();
  const unavailable = (reason) => ({
    provider: "Hybrid Analysis",
    status: "unavailable",
    reason,
    checkedAt,
  });
  if (!apiKey) return unavailable("not_configured");
  let response;
  try {
    response = await fetchImpl(API_URL, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/x-www-form-urlencoded",
        "user-agent": "Falcon Sandbox",
        "api-key": apiKey,
      },
      body: new URLSearchParams({ domain: new URL(url).hostname }).toString(),
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return unavailable("network_error");
  }
  if (response.status === 429) return unavailable("rate_limited");
  if (!response.ok) return unavailable("provider_error");
  try {
    const payload = await response.json();
    const hostname = new URL(url).hostname.toLowerCase();
    const results = (
      Array.isArray(payload?.result) ? payload.result : []
    ).filter((item) => {
      try {
        const candidate = new URL(
          String(item?.submit_name || item?.target_url || ""),
        ).hostname.toLowerCase();
        return candidate === hostname || candidate.endsWith(`.${hostname}`);
      } catch {
        return false;
      }
    });
    const malicious = results.filter(
      (item) => item?.verdict === "malicious",
    ).length;
    const suspicious = results.filter(
      (item) => item?.verdict === "suspicious",
    ).length;
    const threatScores = results
      .map((item) => Number(item?.threat_score))
      .filter(Number.isFinite);
    return {
      provider: "Hybrid Analysis",
      status: results.length ? "found" : "no_match",
      records: results.length,
      malicious,
      suspicious,
      maxThreatScore: threatScores.length ? Math.max(...threatScores) : null,
      verdicts: [
        ...new Set(results.map((item) => item?.verdict).filter(Boolean)),
      ],
      checkedAt,
    };
  } catch {
    return unavailable("invalid_response");
  }
}
