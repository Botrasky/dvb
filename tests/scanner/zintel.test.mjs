import { test } from "node:test";
import assert from "node:assert/strict";
import {
  detectInput,
  mapVirusTotal,
  summarize,
  createProviders,
  handleLookup,
  lookupGuardedVirusTotal,
} from "../../backend/zintel.mjs";
import { createQuotaStore } from "../../backend/zintel-quota.mjs";
const hash = "a".repeat(64);
const quota = { reserve: async () => ({ allowed: true }) };
const json = (data) => new Response(JSON.stringify(data));
const request = (value) =>
  new Request("https://example.com/api/zintel/lookup/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value }),
  });

test("detects domains and supported hashes; rejects private URL components", () => {
  for (const length of [32, 40, 64])
    assert.equal(detectInput("A".repeat(length)).value, "a".repeat(length));
  assert.deepEqual(detectInput("example.com"), {
    type: "url",
    value: "https://example.com/",
  });
  for (const value of [
    "",
    "abc",
    "a".repeat(63),
    "file:///tmp/x",
    "https://u:p@example.com",
    "https://example.com/#secret",
    "https://example.com/?token=x",
  ])
    assert.throws(() => detectInput(value));
});

test("verdicts distinguish completed reports, incomplete results and missing records", () => {
  const clean = { malicious: 0, suspicious: 0, harmless: 1, undetected: 0 };
  assert.equal(mapVirusTotal(clean).status, "no_flags_reported");
  assert.equal(mapVirusTotal({ ...clean, malicious: 1 }).status, "malicious");
  assert.equal(mapVirusTotal({ ...clean, suspicious: 1 }).status, "suspicious");
  assert.equal(mapVirusTotal({ ...clean, harmless: 0 }).status, "unavailable");
  assert.equal(mapVirusTotal({}).status, "unavailable");
  assert.equal(
    mapVirusTotal({ ...clean, malicious: -1 }).status,
    "unavailable",
  );
  assert.equal(summarize([{ status: "unavailable" }]).status, "unavailable");
  assert.equal(
    summarize([{ status: "unknown" }, { status: "unavailable" }]).status,
    "unknown",
  );
  assert.equal(
    summarize([{ status: "unknown" }, { status: "no_flags_reported" }]).status,
    "no_flags_reported",
  );
  assert.equal(
    summarize([{ status: "malicious" }, { status: "no_flags_reported" }])
      .status,
    "malicious",
  );
});

test("providers only contact fixed report APIs; MalwareBazaar must match submitted hash", async () => {
  const calls = [];
  const providers = createProviders({
    virusTotalKey: "test",
    malwareBazaarKey: "test",
    quota,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return url.includes("virustotal")
        ? new Response(null, { status: 404 })
        : json({ query_status: "ok", data: [{ sha256_hash: hash }] });
    },
  });
  assert.equal(
    (await providers[0].lookup(detectInput("example.com"))).status,
    "unknown",
  );
  assert.equal(
    (await providers[1].lookup(detectInput(hash))).status,
    "malicious",
  );
  assert.equal(calls.length, 2);
  assert.ok(calls[0].url.startsWith("https://www.virustotal.com/api/v3/urls/"));
  assert.equal(calls[1].url, "https://mb-api.abuse.ch/api/v1/");
  assert.ok(calls.every((call) => call.options.redirect === "error"));
  const mismatch = createProviders({
    malwareBazaarKey: "test",
    quota,
    fetchImpl: async () =>
      json({ query_status: "ok", data: [{ sha256_hash: "b".repeat(64) }] }),
  });
  assert.equal(
    (await mismatch[1].lookup(detectInput(hash))).status,
    "unavailable",
  );
});

test("limits and provider failures never become unknown", async () => {
  for (const status of [401, 429, 500]) {
    const providers = createProviders({
      virusTotalKey: "test",
      malwareBazaarKey: "test",
      quota,
      fetchImpl: async () => new Response(null, { status }),
    });
    for (const provider of providers)
      assert.equal(
        (await provider.lookup(detectInput(hash))).status,
        "unavailable",
      );
  }
});

test("quota outage blocks new and legacy requests without contacting providers", async () => {
  let calls = 0;
  const opts = {
    virusTotalKey: "test",
    apiKey: "test",
    quota: {
      reserve: async () => {
        throw new Error("secret");
      },
    },
    fetchImpl: async () => {
      calls++;
    },
  };
  assert.equal(
    (await createProviders(opts)[0].lookup(detectInput(hash))).status,
    "unavailable",
  );
  assert.equal(
    (await lookupGuardedVirusTotal("example.com", opts)).status,
    "unavailable",
  );
  assert.equal(calls, 0);
});

test("Redis adapter uses a single atomic reservation and stores no queried input or plaintext key", async () => {
  let body;
  const store = createQuotaStore({
    url: "https://redis.example",
    token: "test",
    fetchImpl: async (_, options) => {
      body = JSON.parse(options.body);
      return json({ result: 1 });
    },
  });
  assert.equal(
    (await store.reserve("virustotal", "secret-api-key")).allowed,
    true,
  );
  assert.equal(body[0], "EVAL");
  assert.equal(body[2], 2);
  assert.ok(!JSON.stringify(body).includes("secret-api-key"));
  for (const result of [0, null, "1"]) {
    const denied = createQuotaStore({
      url: "https://redis.example",
      token: "test",
      fetchImpl: async () => json({ result }),
    });
    assert.equal((await denied.reserve("virustotal", "test")).allowed, false);
  }
  assert.equal(
    (
      await createQuotaStore({ url: "", token: "" }).reserve(
        "virustotal",
        "test",
      )
    ).allowed,
    false,
  );
});

test("stream emits fast source before slow source and summarizes partial coverage", async () => {
  let release;
  const slow = new Promise((resolve) => {
    release = resolve;
  });
  const response = await handleLookup(request(hash), {
    providers: [
      { name: "slow", types: ["hash"], lookup: () => slow },
      {
        name: "fast",
        types: ["hash"],
        lookup: async () => ({ source: "fast", status: "unknown" }),
      },
    ],
  });
  const reader = response.body.getReader();
  const read = async () =>
    JSON.parse(new TextDecoder().decode((await reader.read()).value));
  assert.equal((await read()).type, "start");
  assert.equal((await read()).result.source, "fast");
  release({ source: "slow", status: "unavailable" });
  assert.equal((await read()).result.source, "slow");
  assert.deepEqual((await read()).summary, {
    status: "unknown",
    responding: 1,
    total: 2,
  });
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("endpoint rejects invalid/oversized input and foreign origin before provider access", async () => {
  assert.equal((await handleLookup(request("x".repeat(17000)))).status, 413);
  assert.equal((await handleLookup(request("bad"))).status, 400);
  const cross = request(hash);
  cross.headers.set("origin", "https://evil.example");
  assert.equal((await handleLookup(cross)).status, 403);
  assert.equal(
    (await handleLookup(new Request("https://example.com"))).status,
    405,
  );
});
