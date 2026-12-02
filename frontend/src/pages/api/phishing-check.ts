import { handlePhishingCheck } from "../../../../backend/phishing-check.mjs";
import { lookupGuardedVirusTotal } from "../../../../backend/zintel.mjs";
import { createQuotaStore } from "../../../../backend/zintel-quota.mjs";
import { lookupGoogleSafeBrowsing } from "../../../../backend/google-safe-browsing.mjs";
import { lookupHybridAnalysis } from "../../../../backend/hybrid-analysis.mjs";

export const prerender = false;

export async function POST({ request }: { request: Request }) {
  return handlePhishingCheck(request, {
    lookup: (url: string) =>
      lookupGuardedVirusTotal(url, { apiKey: import.meta.env.VIRUSTOTAL_API, quota: createQuotaStore({
        url: import.meta.env.UPSTASH_REDIS_REST_URL ?? import.meta.env.KV_REST_API_URL,
        token: import.meta.env.UPSTASH_REDIS_REST_TOKEN ?? import.meta.env.KV_REST_API_TOKEN,
      }) }),
    lookupGoogle: (url: string) =>
      lookupGoogleSafeBrowsing(url, { apiKey: import.meta.env.GOOGLE_SAFE_BROWSING_API_KEY }),
    lookupHybrid: (url: string) =>
      lookupHybridAnalysis(url, { apiKey: import.meta.env.HYBRID_ANALYSIS_API_KEY }),
  });
}
