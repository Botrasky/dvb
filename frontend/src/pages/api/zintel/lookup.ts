import { handleLookup, createProviders } from "../../../../../backend/zintel.mjs";
import { createQuotaStore } from "../../../../../backend/zintel-quota.mjs";
export const prerender = false;
export async function POST({ request }: { request: Request }) {
  // Remain unavailable until the complete approved provider setup is present.
  const configured = Boolean(import.meta.env.VIRUSTOTAL_API && import.meta.env.MALWAREBAZAAR_API_KEY && import.meta.env.UPSTASH_REDIS_REST_URL && import.meta.env.UPSTASH_REDIS_REST_TOKEN);
  return handleLookup(request, { providers: createProviders({
    virusTotalKey: configured ? import.meta.env.VIRUSTOTAL_API : "",
    malwareBazaarKey: configured ? import.meta.env.MALWAREBAZAAR_API_KEY : "",
    quota: createQuotaStore({ url: import.meta.env.UPSTASH_REDIS_REST_URL, token: import.meta.env.UPSTASH_REDIS_REST_TOKEN }),
  }) });
}
