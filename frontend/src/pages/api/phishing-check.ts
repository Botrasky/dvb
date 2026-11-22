import { handlePhishingCheck } from "../../../../backend/phishing-check.mjs";
import { lookupVirusTotal } from "../../../../backend/virustotal.mjs";
import { lookupGoogleSafeBrowsing } from "../../../../backend/google-safe-browsing.mjs";
import { lookupHybridAnalysis } from "../../../../backend/hybrid-analysis.mjs";

export const prerender = false;

export async function POST({ request }: { request: Request }) {
  return handlePhishingCheck(request, {
    lookup: (url: string) =>
      lookupVirusTotal(url, { apiKey: import.meta.env.VIRUSTOTAL_API }),
    lookupGoogle: (url: string) =>
      lookupGoogleSafeBrowsing(url, { apiKey: import.meta.env.GOOGLE_SAFE_BROWSING_API_KEY }),
    lookupHybrid: (url: string) =>
      lookupHybridAnalysis(url, { apiKey: import.meta.env.HYBRID_ANALYSIS_API_KEY }),
  });
}
