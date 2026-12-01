import { createHash } from "node:crypto";

// All windows are reserved together. Only counters and expiry are persisted.
export const RESERVE_SCRIPT = `
for i=1,#KEYS do
  if tonumber(redis.call('GET',KEYS[i]) or '0') >= tonumber(ARGV[i*2-1]) then
    return 0
  end
end
for i=1,#KEYS do
  local n=redis.call('INCR',KEYS[i])
  if n==1 then redis.call('PEXPIRE',KEYS[i],ARGV[i*2]) end
end
return 1`;

export function createQuotaStore({
  url = process.env.UPSTASH_REDIS_REST_URL,
  token = process.env.UPSTASH_REDIS_REST_TOKEN,
  fetchImpl = globalThis.fetch,
} = {}) {
  return {
    async reserve(provider, apiKey) {
      if (!url || !token)
        return { allowed: false, reason: "quota_not_configured" };
      try {
        const endpoint = new URL(url);
        if (
          endpoint.protocol !== "https:" ||
          endpoint.username ||
          endpoint.password
        )
          throw new Error();
        if (!["virustotal", "malwarebazaar"].includes(provider))
          throw new Error();
        const fingerprint = createHash("sha256").update(apiKey).digest("hex");
        const prefix = `zintel:quota:{${provider}:${fingerprint}}`;
        // Conservative application budgets, not claimed MalwareBazaar entitlements.
        // A 24-hour spacing bucket avoids bursts at day-window boundaries.
        const spacing = provider === "virustotal" ? 180_000 : 900_000;
        const response = await fetchImpl(endpoint.href, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify([
            "EVAL",
            RESERVE_SCRIPT,
            2,
            `${prefix}:spacing`,
            `${prefix}:budget`,
            1,
            spacing,
            1000,
            31 * 86400_000,
          ]),
          redirect: "error",
          signal: AbortSignal.timeout(3000),
        });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (data.error || ![0, 1].includes(data.result)) throw new Error();
        return {
          allowed: data.result === 1,
          reason: data.result === 1 ? undefined : "quota_limited",
        };
      } catch {
        return { allowed: false, reason: "quota_unavailable" };
      }
    },
  };
}
