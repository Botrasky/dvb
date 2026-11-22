import assert from "node:assert/strict";
import test from "node:test";
import { reputationVerdict } from "../../backend/reputation-verdict.mjs";

test("VirusTotal evidence yields conservative first-stage verdicts", () => {
  const vt = (malicious, suspicious, total = 80) => ({
    status: "found",
    stats: { malicious, suspicious, total },
  });
  assert.equal(reputationVerdict(vt(3, 0)).level, "known_threat");
  assert.equal(reputationVerdict(vt(1, 0)).level, "suspicious");
  assert.deepEqual(reputationVerdict(vt(0, 0)), {
    level: "no_known_threat_found",
    reason: "no_virustotal_detection",
  });
  assert.equal(
    reputationVerdict({ status: "not_found" }).level,
    "inconclusive",
  );
  assert.equal(
    reputationVerdict({ status: "unavailable" }).level,
    "inconclusive",
  );
});

test("combined evidence raises confidence only when providers agree", () => {
  const clean = {
    status: "found",
    stats: { malicious: 0, suspicious: 0, total: 80 },
  };
  const malicious = {
    status: "found",
    stats: { malicious: 4, suspicious: 0, total: 80 },
  };
  const combined = reputationVerdict(
    malicious,
    { status: "found", threatTypes: ["SOCIAL_ENGINEERING"] },
    { status: "no_match" },
  );
  assert.equal(combined.level, "known_threat");
  assert.ok(combined.score >= 75);
  assert.equal(combined.reason, "weighted_provider_evidence");
  assert.equal(
    reputationVerdict(clean, { status: "no_match" }).level,
    "no_known_threat_found",
  );
  assert.equal(
    reputationVerdict({ status: "unavailable" }, { status: "no_match" })
      .confidence,
    "low",
  );
});
