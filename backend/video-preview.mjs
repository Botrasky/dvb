// oEmbed checks metadata, not a guarantee of playback in every visitor's browser.
const cache = new Map();
const ttl = 30 * 60 * 1000;
export async function validateVideoPreview(
  videoId,
  fetcher = fetch,
  now = Date.now(),
) {
  if (!/^[\w-]{11}$/.test(videoId || ""))
    return { status: "unavailable", reason: "invalid-id" };
  const hit = cache.get(videoId);
  if (hit && hit.expires > now) return hit.value;
  let value = { status: "unknown", checkedAt: new Date(now).toISOString() };
  try {
    const url = new URL("https://www.youtube.com/oembed");
    url.searchParams.set("url", "https://www.youtube.com/watch?v=" + videoId);
    url.searchParams.set("format", "json");
    const response = await fetcher(url, { signal: AbortSignal.timeout(4000) });
    if (response.ok) {
      const data = await response.json();
      if (
        data.type === "video" &&
        Number(data.width) > 0 &&
        Number(data.height) > 0
      ) {
        value = {
          ...value,
          status: "metadata-available",
          landscape: Number(data.width) > Number(data.height),
        };
      }
    } else if ([401, 404].includes(response.status)) {
      value = {
        ...value,
        status: "unavailable",
        reason: "metadata-unavailable",
      };
    }
  } catch {
    /* Network failures do not prove that a video cannot play. */
  }
  if (cache.size >= 256) cache.delete(cache.keys().next().value);
  cache.set(videoId, {
    value,
    expires: now + (value.status === "unknown" ? 60000 : ttl),
  });
  return value;
}
