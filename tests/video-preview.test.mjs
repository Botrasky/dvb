import test from "node:test";
import assert from "node:assert/strict";
import { validateVideoPreview } from "../backend/video-preview.mjs";

test("metadata validation caches successful checks without claiming playback", async () => {
  let calls = 0;
  const fetcher = async () => {
    calls++;
    return {
      ok: true,
      json: async () => ({ type: "video", width: 480, height: 270 }),
    };
  };
  const first = await validateVideoPreview("abcdefghijk", fetcher, 1000);
  assert.equal(first.status, "metadata-available");
  assert.equal(first.landscape, true);
  assert.deepEqual(
    await validateVideoPreview("abcdefghijk", fetcher, 2000),
    first,
  );
  assert.equal(calls, 1);
});
test("network errors remain unknown and expire quickly", async () => {
  let calls = 0;
  const fetcher = async () => {
    calls++;
    throw Error("offline");
  };
  assert.equal(
    (await validateVideoPreview("bcdefghijkl", fetcher, 1000)).status,
    "unknown",
  );
  await validateVideoPreview("bcdefghijkl", fetcher, 62000);
  assert.equal(calls, 2);
});
test("missing metadata and portrait metadata are distinguished", async () => {
  assert.equal(
    (
      await validateVideoPreview("cdefghijklm", async () => ({
        ok: false,
        status: 404,
      }))
    ).status,
    "unavailable",
  );
  assert.equal(
    (
      await validateVideoPreview("defghijklmn", async () => ({
        ok: true,
        json: async () => ({ type: "video", width: 270, height: 480 }),
      }))
    ).landscape,
    false,
  );
  assert.equal(
    (await validateVideoPreview("../invalid")).status,
    "unavailable",
  );
});
