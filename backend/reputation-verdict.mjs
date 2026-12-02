const WEIGHTS = {
  virustotal: 0.425,
  hybrid_analysis: 0.425,
  google_safe_browsing: 0.15,
};
function signal(provider, kind) {
  if (
    !provider ||
    provider.status === "unavailable" ||
    provider.status === "not_found"
  )
    return null;
  if (kind === "virustotal" && provider.status === "found") {
    const total = Math.max(1, Number(provider.stats?.total) || 1);
    const m = Number(provider.stats?.malicious) || 0;
    const s = Number(provider.stats?.suspicious) || 0;
    return Math.min(
      100,
      m
        ? 82 + Math.min(18, (m / total) * 100)
        : s
          ? 58 + Math.min(20, (s / total) * 100)
          : 5,
    );
  }
  if (kind === "hybrid_analysis" && provider.status === "found")
    return provider.malicious > 0
      ? Math.max(85, Math.min(100, Number(provider.maxThreatScore) || 85))
      : provider.suspicious > 0
        ? Math.max(60, Math.min(80, Number(provider.maxThreatScore) || 65))
        : 5;
  if (kind === "google_safe_browsing" && provider.status === "found")
    return provider.threatTypes?.length ? 95 : 5;
  return provider.status === "no_match" ? 5 : null;
}
/** Weighted, explainable provider fusion. Google is corroborating evidence, not a safety override. */
export function reputationVerdict(virusTotal, google, hybrid) {
  if (google === undefined) {
    const stats = virusTotal?.status === "found" ? virusTotal.stats : null;
    if (stats?.malicious >= 3)
      return { level: "known_threat", reason: "virustotal_consensus" };
    if (stats && (stats.malicious > 0 || stats.suspicious > 0))
      return { level: "suspicious", reason: "virustotal_detections" };
    if (stats?.total > 0 && stats.malicious === 0 && stats.suspicious === 0)
      return {
        level: "no_known_threat_found",
        reason: "no_virustotal_detection",
      };
    return { level: "inconclusive", reason: "no_virustotal_report" };
  }
  google ??= { status: "unavailable" };
  hybrid ??= { status: "unavailable" };
  const inputs = [
    ["virustotal", virusTotal],
    ["hybrid_analysis", hybrid],
    ["google_safe_browsing", google],
  ];
  const allScored = inputs
    .map(([name, provider]) => ({
      name,
      provider,
      signal: signal(provider, name),
      weight: WEIGHTS[name],
    }))
    .filter((item) => item.signal !== null);
  const scored = allScored.some((item) => item.signal >= 50)
    ? allScored.filter((item) => item.signal >= 50)
    : allScored;
  if (!scored.length)
    return {
      level: "inconclusive",
      score: 50,
      confidence: "low",
      reason: "insufficient_provider_coverage",
      sources: [],
    };
  const totalWeight = scored.reduce((sum, item) => sum + item.weight, 0);
  const score = Math.round(
    scored.reduce((sum, item) => sum + item.signal * item.weight, 0) /
      totalWeight,
  );
  const malicious = scored.some(
    ({ name, provider }) =>
      (name === "virustotal" && provider.stats?.malicious >= 3) ||
      (name === "hybrid_analysis" && provider.malicious > 0) ||
      (name === "google_safe_browsing" && provider.status === "found"),
  );
  const level =
    malicious || score >= 75
      ? "known_threat"
      : score >= 35
        ? "suspicious"
        : score <= 15 && scored.length >= 2
          ? "no_known_threat_found"
          : "inconclusive";
  const confidence =
    malicious && score >= 85 && scored.length >= 2
      ? "high"
      : scored.length === 3 && (score >= 75 || score <= 15)
        ? "high"
        : scored.length >= 2
          ? "medium"
          : "low";
  return {
    level,
    score,
    confidence,
    reason: malicious
      ? "weighted_provider_evidence"
      : level === "no_known_threat_found"
        ? "weighted_no_known_match"
        : "weighted_insufficient_consensus",
    sources: scored.map(({ name, provider, signal: value, weight }) => ({
      provider: name,
      signal: Math.round(value),
      weight,
      status: provider.status,
    })),
  };
}
