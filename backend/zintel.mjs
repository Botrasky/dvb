import { normalizeLookupUrl, lookupVirusTotal } from "./virustotal.mjs";
import { createQuotaStore } from "./zintel-quota.mjs";

const unavailable = (source, reason = "provider_error") => ({
  source,
  status: "unavailable",
  reason,
});

export function detectInput(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 8192)
    throw new Error("Enter a URL or MD5, SHA-1, or SHA-256 hash.");
  const input = value.trim();
  if (/^(?:[a-f\d]{32}|[a-f\d]{40}|[a-f\d]{64})$/i.test(input))
    return { type: "hash", value: input.toLowerCase() };
  if (/\s/.test(input) || /^[a-f\d]+$/i.test(input))
    throw new Error("Invalid URL or hash.");
  const url = normalizeLookupUrl(input);
  if (!new URL(url).hostname.includes("."))
    throw new Error("Enter a complete domain.");
  return { type: "url", value: url };
}

async function reserve(quota, provider, key) {
  if (!key) return { allowed: false, reason: "not_configured" };
  try {
    return await quota.reserve(provider, key);
  } catch {
    return { allowed: false, reason: "quota_unavailable" };
  }
}

// The legacy endpoint uses the same guard as ZIntel, for the same API key.
export async function lookupGuardedVirusTotal(
  value,
  {
    apiKey = process.env.VIRUSTOTAL_API,
    quota = createQuotaStore(),
    fetchImpl = globalThis.fetch,
  } = {},
) {
  normalizeLookupUrl(value);
  const gate = await reserve(quota, "virustotal", apiKey);
  if (!gate.allowed)
    return {
      provider: "VirusTotal",
      status: "unavailable",
      reason: gate.reason,
    };
  return lookupVirusTotal(value, { apiKey, fetchImpl });
}

export function mapVirusTotal(stats) {
  const names = ["malicious", "suspicious", "harmless", "undetected"];
  if (
    !stats ||
    names.some((name) => !Number.isSafeInteger(stats[name]) || stats[name] < 0)
  )
    return unavailable("VirusTotal", "invalid_response");
  const status = stats.malicious
    ? "malicious"
    : stats.suspicious
      ? "suspicious"
      : stats.harmless + stats.undetected > 0
        ? "no_flags_reported"
        : "unavailable";
  return {
    source: "VirusTotal",
    status,
    ...(status === "unavailable" ? { reason: "incomplete_report" } : {}),
    detections: { malicious: stats.malicious, suspicious: stats.suspicious },
  };
}

export function createProviders({
  virusTotalKey = process.env.VIRUSTOTAL_API,
  malwareBazaarKey = process.env.MALWAREBAZAAR_API_KEY,
  quota = createQuotaStore(),
  fetchImpl = globalThis.fetch,
} = {}) {
  async function request(source, url, options) {
    try {
      const response = await fetchImpl(url, {
        ...options,
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 404 && source === "VirusTotal")
        return { missing: true };
      if (!response.ok)
        return {
          error: response.status === 429 ? "rate_limited" : "provider_error",
        };
      return { data: await response.json() };
    } catch {
      return { error: "provider_unavailable" };
    }
  }
  return [
    {
      name: "VirusTotal",
      types: ["url", "hash"],
      async lookup(input) {
        const gate = await reserve(quota, "virustotal", virusTotalKey);
        if (!gate.allowed) return unavailable("VirusTotal", gate.reason);
        const id =
          input.type === "hash"
            ? input.value
            : Buffer.from(input.value).toString("base64url");
        const result = await request(
          "VirusTotal",
          `https://www.virustotal.com/api/v3/${input.type === "hash" ? "files" : "urls"}/${encodeURIComponent(id)}`,
          {
            method: "GET",
            headers: { "x-apikey": virusTotalKey, accept: "application/json" },
          },
        );
        if (result.missing) return { source: "VirusTotal", status: "unknown" };
        if (result.error) return unavailable("VirusTotal", result.error);
        return mapVirusTotal(
          result.data?.data?.attributes?.last_analysis_stats,
        );
      },
    },
    {
      name: "MalwareBazaar",
      types: ["hash"],
      async lookup(input) {
        const gate = await reserve(quota, "malwarebazaar", malwareBazaarKey);
        if (!gate.allowed) return unavailable("MalwareBazaar", gate.reason);
        const result = await request(
          "MalwareBazaar",
          "https://mb-api.abuse.ch/api/v1/",
          {
            method: "POST",
            headers: {
              "Auth-Key": malwareBazaarKey,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
              query: "get_info",
              hash: input.value,
            }).toString(),
          },
        );
        if (result.error) return unavailable("MalwareBazaar", result.error);
        if (result.data?.query_status === "hash_not_found")
          return { source: "MalwareBazaar", status: "unknown" };
        const matches =
          result.data?.query_status === "ok" &&
          Array.isArray(result.data.data) &&
          result.data.data.some((record) =>
            [record?.md5_hash, record?.sha1_hash, record?.sha256_hash].some(
              (hash) =>
                typeof hash === "string" && hash.toLowerCase() === input.value,
            ),
          );
        return matches
          ? { source: "MalwareBazaar", status: "malicious" }
          : unavailable("MalwareBazaar", "invalid_response");
      },
    },
  ];
}

export function summarize(results) {
  const responding = results.filter(
    (result) => result.status !== "unavailable",
  );
  const status =
    ["malicious", "suspicious", "no_flags_reported", "unknown"].find((status) =>
      responding.some((result) => result.status === status),
    ) || "unavailable";
  return { status, responding: responding.length, total: results.length };
}

export async function handleLookup(
  request,
  { providers = createProviders() } = {},
) {
  const error = (message, status) =>
    Response.json(
      { error: message },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  if (request.method !== "POST") return error("Use POST.", 405);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    return error("Origin not allowed.", 403);
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    return error("Use JSON.", 415);
  let input;
  try {
    const reader = request.body?.getReader();
    if (!reader) return error("Enter a URL or hash.", 400);
    const chunks = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 16384) {
        void reader.cancel();
        return error("Input too long.", 413);
      }
      chunks.push(Buffer.from(value));
    }
    input = detectInput(
      JSON.parse(Buffer.concat(chunks).toString("utf8")).value,
    );
  } catch {
    return error(
      "Enter a valid URL without credentials, fragments or sensitive parameters, or a supported hash.",
      400,
    );
  }
  const selected = providers.filter((provider) =>
    provider.types.includes(input.type),
  );
  let cancelled = false;
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event) => {
        if (!cancelled)
          controller.enqueue(
            new TextEncoder().encode(JSON.stringify(event) + "\n"),
          );
      };
      send({
        type: "start",
        inputType: input.type,
        sources: selected.map((provider) => provider.name),
      });
      const results = await Promise.all(
        selected.map(async (provider) => {
          let result;
          try {
            result = await provider.lookup(input);
          } catch {
            result = unavailable(provider.name);
          }
          send({ type: "source_result", result });
          return result;
        }),
      );
      send({ type: "complete", summary: summarize(results) });
      if (!cancelled) controller.close();
    },
    cancel() {
      cancelled = true;
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
