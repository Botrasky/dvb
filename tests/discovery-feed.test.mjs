import test from "node:test";
import assert from "node:assert/strict";
import { parseFeed } from "../backend/security-brief-legacy.mjs";

const publisher = {
  name: "Test channel",
  kind: "Video",
  feed: "https://www.youtube.com/feeds/videos.xml?channel_id=test",
  hosts: ["www.youtube.com"],
  imageHosts: ["i.ytimg.com"],
};
test("YouTube Atom entries keep real thumbnails, IDs, dates and decoded titles", () => {
  const [item] = parseFeed(
    `<feed><entry>
    <title>Lab &amp; theory</title><published>2026-12-01T10:00:00Z</published>
    <link rel="alternate" href="https://www.youtube.com/watch?v=abcdefghijk"/>
    <yt:videoId>abcdefghijk</yt:videoId>
    <media:group><media:thumbnail url="https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg"/></media:group>
  </entry></feed>`,
    publisher,
  );
  assert.equal(item.title, "Lab & theory");
  assert.equal(item.videoId, "abcdefghijk");
  assert.match(item.image, /^https:\/\/i.ytimg.com\//);
});
test("RSS podcast artwork works while audio enclosures stay out of image fields", () => {
  const source = {
    ...publisher,
    hosts: ["darknetdiaries.com"],
    imageHosts: ["f.prxu.org"],
  };
  const [item] = parseFeed(
    `<rss><channel><item><title>Episode</title>
    <link>https://darknetdiaries.com/episode/183/</link><pubDate>Mon, 01 Dec 2025 10:00:00 GMT</pubDate>
    <enclosure url="https://f.prxu.org/audio.mp3" type="audio/mpeg"/>
    <itunes:image href="https://f.prxu.org/episode.jpg"/></item></channel></rss>`,
    source,
  );
  assert.equal(item.image, "https://f.prxu.org/episode.jpg");
});
test("Feed links and images still obey allowed hosts and valid dates", () => {
  const item = (url, date) =>
    `<entry><title>Example</title><link href="${url}"/><published>${date}</published><yt:videoId>bad-id</yt:videoId><media:thumbnail url="https://evil.example/image.jpg"/></entry>`;
  assert.equal(
    parseFeed(item("https://evil.example/watch", "2026-12-01"), publisher)
      .length,
    0,
  );
  assert.equal(
    parseFeed(item("https://www.youtube.com/watch", "invalid"), publisher)
      .length,
    0,
  );
  const [safe] = parseFeed(
    item("https://www.youtube.com/watch", "2026-12-01"),
    publisher,
  );
  assert.equal(safe.image, undefined);
  assert.equal(safe.videoId, undefined);
});
test("Existing RSS news entries preserve title, description, source and date", () => {
  const [item] = parseFeed(
    "<rss><item><title>News</title><link>https://www.youtube.com/news</link><pubDate>Mon, 01 Dec 2025 10:00:00 GMT</pubDate><description><![CDATA[<p>Details &amp; context</p>]]></description></item></rss>",
    publisher,
  );
  assert.equal(item.summary, "Details & context");
  assert.equal(item.source, publisher.name);
  assert.equal(item.date, "2025-12-01T10:00:00.000Z");
});
