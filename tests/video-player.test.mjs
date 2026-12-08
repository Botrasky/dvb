import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";

test("hover gates playback, reuses iframe and advances after twenty seconds", async () => {
  const fields = new Map();
  const field = (name) => {
    if (!fields.has(name))
      fields.set(name, {
        dataset: {},
        style: {},
        listeners: {},
        hidden: false,
        setAttribute() {},
        removeAttribute() {},
        replaceChildren(...children) {
          this.children = children;
        },
        addEventListener(event, fn) {
          this.listeners[event] = fn;
        },
      });
    return fields.get(name);
  };
  const section = {
    dataset: { mode: "videos" },
    listeners: {},
    querySelector: (selector) => field(selector),
    querySelectorAll: () => [],
    addEventListener(event, fn) {
      this.listeners[event] = fn;
    },
  };
  let observer,
    instance,
    constructions = 0,
    interval;
  const context = {
    catalog: {
      items: ["abcdefghijk", "bcdefghijkl", "cdefghijklm", "defghijklmn"].map(
        (id, i) => ({
          category: "videos",
          videoId: id,
          title: "Video " + i,
          source: "Test",
          kind: "Video",
          date: "2026-12-07",
          url: "https://www.youtube.com/watch?v=" + id,
          image: "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg",
        }),
      ),
    },
    matchMedia: (query) => ({
      matches: query.includes("hover"),
      addEventListener() {},
    }),
    document: {
      hidden: false,
      querySelectorAll: () => [section],
      createElement: () => ({}),
      addEventListener() {},
    },
    location: { origin: "https://example.com" },
    sessionStorage: { getItem: () => null, setItem() {} },
    URL,
    URLSearchParams,
    Intl,
    Date,
    AbortSignal,
    Image: class {},
    fetch: async () => ({ ok: false }),
    setTimeout: () => 1,
    clearTimeout() {},
    setInterval: (fn) => {
      interval = fn;
      return 1;
    },
    clearInterval: () => {
      interval = undefined;
    },
    IntersectionObserver: class {
      constructor(fn) {
        observer = fn;
      }
      observe() {}
    },
  };
  const states = { PLAYING: 1, PAUSED: 2, ENDED: 0 };
  context.window = {
    YT: {
      PlayerState: states,
      Player: class {
        constructor(frame, options) {
          constructions++;
          instance = this;
          this.frame = frame;
          this.events = options.events;
          this.time = 0;
          this.plays = 0;
          queueMicrotask(() => this.events.onReady({ target: this }));
        }
        getIframe() {
          return this.frame;
        }
        cueVideoById(value) {
          this.id = value.videoId;
          this.time = 0;
        }
        mute() {}
        unMute() {}
        playVideo() {
          this.plays++;
          this.events.onStateChange({ target: this, data: 1 });
        }
        pauseVideo() {
          this.events.onStateChange({ target: this, data: 2 });
        }
        getCurrentTime() {
          return this.time;
        }
        destroy() {
          this.destroyed = true;
        }
      },
    },
  };
  const source = (
    await readFile(
      new URL("../frontend/js/discovery.js", import.meta.url),
      "utf8",
    )
  ).replace(/^import .*;\n/, "");
  vm.runInNewContext(source, context);
  section.listeners.pointerenter();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(constructions, 0, "offscreen hover must not construct player");
  observer([{ isIntersecting: true, intersectionRatio: 1 }]);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(constructions, 1);
  assert.match(instance.frame.allow, /autoplay/);
  assert.equal(field("[data-media]").dataset.previewState, "playing");
  for (let i = 0; i < 3; i++) {
    field("[data-next]").listeners.click();
    assert.equal(constructions, 1, "slide changes reuse iframe");
    assert.equal(field("[data-counter]").textContent, i + 2 + " / 4");
  }
  instance.time = 10;
  interval();
  assert.equal(
    field("[data-counter]").textContent,
    "4 / 4",
    "continue playing at ten seconds",
  );
  instance.time = 19.9;
  interval();
  assert.equal(
    field("[data-counter]").textContent,
    "4 / 4",
    "continue until twenty seconds",
  );
  instance.time = 20;
  interval();
  assert.equal(field("[data-counter]").textContent, "1 / 4");
  section.listeners.pointerleave();
  assert.equal(field("[data-media]").dataset.previewState, "poster");
  const plays = instance.plays;
  observer([{ isIntersecting: false, intersectionRatio: 0 }]);
  assert.equal(instance.plays, plays);
  assert.equal(instance.destroyed, undefined);
});
