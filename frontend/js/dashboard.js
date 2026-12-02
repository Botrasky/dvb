import { setupGalleryPlayback } from './gallery-playback.js';

import sectors from '../src/lib/sector-reading.json';

const sectorByPublisher = new Map(Object.entries(sectors).flatMap(([edition, stories]) =>
  stories.map(story => [story.source, edition])
));
const researchSources = new Set(['Cloudflare', 'Palo Alto Unit 42', 'IBM Research', 'IBM X-Force']);
const feed = fetch('/api/security-brief/', { signal: AbortSignal.timeout(7000) })
  .then(response => response.ok ? response.json() : null)
  .catch(() => null);

document.querySelectorAll('.brief[data-edition]').forEach(section => {
  const part = name => section.querySelector(`[data-part="${name}"]`);
  const slide = part('slide');
  const edition = section.dataset.edition;
  const belongs = story => (sectorByPublisher.get(story.source) ||
    (researchSources.has(story.source) ? 'research' : 'advisories')) === edition;
  const picks = sectors[edition] ?? [
    {
      source: 'NIST', kind: 'Standards', title: 'NIST Cybersecurity Framework 2.0',
      summary: 'Start with the framework behind many cybersecurity programs. It covers how to govern, identify, protect, detect, respond, and recover.',
      url: 'https://www.nist.gov/publications/nist-cybersecurity-framework-csf-20',
      image: 'https://www.nist.gov/sites/default/files/images/2024/04/15/CSF-wheel-revamp-v5-transparent_Op%203.png',
    },
    {
      source: 'CISA', kind: 'Cybersecurity advisories', title: 'CISA cybersecurity alerts and advisories',
      summary: 'Official alerts on current cyber threats and vulnerabilities, plus detailed security guidance and recommended actions.',
      url: 'https://www.cisa.gov/news-events/cybersecurity-advisories',
    },
    {
      source: 'Cloudflare', kind: 'Security research', title: 'The post-quantum future of web privacy',
      summary: 'How post-quantum cryptography could help protect the privacy protocols that websites use to prevent abuse.',
      url: 'https://blog.cloudflare.com/vole-mole/',
    },
    {
      source: 'Palo Alto Unit 42', kind: 'Threat intelligence', title: 'Latest research from Unit 42',
      summary: 'Threat research, incident response findings, and practical guidance from Palo Alto Networks Unit 42.',
      url: 'https://unit42.paloaltonetworks.com/',
    },
    {
      source: 'IBM Research', kind: 'Security research', title: 'Security research from IBM',
      summary: 'Research and analysis covering vulnerabilities, privacy, cryptography, identity, and emerging threats.',
      url: 'https://www.ibm.com/think/x-force',
    },
    {
      source: 'NVD', kind: 'Vulnerability database', title: 'Browse the National Vulnerability Database',
      summary: 'Search CVE records, CVSS severity scores, affected software, exploit references, and vendor advisories. Use it to verify a vulnerability before patching a system or documenting a finding in a lab writeup.',
      url: 'https://nvd.nist.gov/vuln/search',
    },
    {
      source: 'The Hacker News', kind: 'Threat news', title: 'Latest from The Hacker News',
      summary: 'Find reporting on new threats, security flaws, and cyberattacks.',
      url: 'https://thehackernews.com/',
    },
    {
      source: 'BleepingComputer', kind: 'Incidents & patches', title: 'BleepingComputer security news',
      summary: 'Follow security incidents, malware campaigns, and patch releases.',
      url: 'https://www.bleepingcomputer.com/news/security/',
    },
  ].filter(belongs);
  const publishers = new Map([
    ['NIST', ['nist', 'NIST', '/assets/publisher-marks/nist-mark.png', '/assets/publisher-marks/nist-mark.png']],
    ['CISA', ['cisa', 'CISA', '/assets/publisher-marks/cisa.png', '/assets/publisher-marks/cisa.png']],
    ['Cloudflare', ['cloudflare', 'Cloudflare', '/assets/publisher-marks/cloudflare.svg', '/assets/publisher-marks/cloudflare.svg']],
    ['Palo Alto Unit 42', ['unit42', 'Palo Alto Unit 42', '/assets/publisher-marks/unit42.svg', '/assets/publisher-marks/unit42-icon.png']],
    ['IBM Research', ['ibm', 'IBM Security Research', '/assets/publisher-marks/ibm-logo.png', '/assets/publisher-marks/ibm-logo.png']],
    ['NVD', ['nvd', 'NVD', '/assets/publisher-marks/nist-mark.png', '/assets/publisher-marks/nist-mark.png', 'NIST']],
    ['The Hacker News', ['thn', 'The Hacker News', '/assets/publisher-marks/the-hacker-news.jpg', '/assets/publisher-marks/the-hacker-news-icon.jpg']],
    ['BleepingComputer', ['bc', 'BleepingComputer', '/assets/publisher-marks/bleepingcomputer-logo.png', '/assets/publisher-marks/bleepingcomputer-icon.png']],
    ['CybersecurityNews', ['csn', 'CybersecurityNews', '', '']],
    ['Boeing', ['boeing', 'Boeing', '/assets/publisher-marks/boeing-sector.svg', '/assets/publisher-marks/boeing-sector.svg']],
    ['EASA', ['easa', 'EASA', '/assets/publisher-marks/easa-sector.svg', '/assets/publisher-marks/easa-sector.svg']],
    ['Lockheed Martin', ['lockheed', 'Lockheed Martin', '/assets/publisher-marks/lockheed-sector.svg', '/assets/publisher-marks/lockheed-sector.svg']],
    ['U.S. DoD', ['dod', 'U.S. Department of Defense', '/assets/publisher-marks/dod-sector.svg', '/assets/publisher-marks/dod-sector.svg']],
    ['SEC', ['sec', 'U.S. Securities and Exchange Commission', '/assets/publisher-marks/sec-sector.svg', '/assets/publisher-marks/sec-sector.svg']],
    ['FDA', ['fda', 'U.S. Food and Drug Administration', '/assets/publisher-marks/fda-sector.svg', '/assets/publisher-marks/fda-sector.svg']],
    ['Ascension', ['ascension', 'Ascension', '/assets/publisher-marks/ascension-sector.svg', '/assets/publisher-marks/ascension-sector.svg']],
  ]);
  const thumb = part('thumb');
  const thumbLabel = part('thumb-label');
  const thumbImage = part('thumb-image');
  const thumbMeta = part('thumb-meta');
  const thumbHeadline = part('thumb-headline');
  const thumbSummary = part('thumb-summary');
  const thumbDate = part('thumb-date');
  const source = part('source');
  const sourceMark = part('source-mark');
  const sourceLogo = sourceMark?.querySelector('img');
  const briefDate = part('date');
  const headline = thumbHeadline;
  const summary = thumbSummary;
  const original = part('link');
  const overlayLink = part('thumb-link');
  const counter = part('counter');
  const status = part('state');
  const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  let stories = picks;
  let active = 0;
  let interacted = false;
  function renderThumbnail(story) {
    const [style, label, logo, badgeLogo, badgeLabel] = publishers.get(story.source) || [edition, story.source, '', ''];
    thumb.dataset.publisher = style;
    sourceMark.dataset.publisher = style;
    sourceMark.hidden = !badgeLogo;
    delete thumb.dataset.media;
    thumbLabel.textContent = label;
    thumbLabel.hidden = false;
    thumbImage.replaceChildren();
    if (sourceLogo) {
      sourceLogo.hidden = !badgeLogo;
      if (badgeLogo) {
        sourceLogo.src = badgeLogo;
        sourceLogo.alt = `${badgeLabel || label} logo`;
      } else {
        sourceLogo.removeAttribute('src');
        sourceLogo.alt = '';
      }
    }

    function addImage(url, type, fallback) {
      if (!url) return fallback?.();
      const image = document.createElement('img');
      image.alt = '';
      image.decoding = 'async';
      image.referrerPolicy = 'no-referrer';
      image.className = type;
      image.addEventListener('load', () => {
        image.classList.add('is-ready');
        thumb.dataset.media = type;
        thumbLabel.hidden = true;
      }, { once: true });
      image.addEventListener('error', () => {
        image.remove();
        fallback?.();
      }, { once: true });
      image.src = url;
      thumbImage.append(image);
    }

    const showLogo = () => addImage(logo, 'is-logo');
    if (typeof story.image !== 'string' || !story.image.startsWith('https://')) return showLogo();
    addImage(story.image, 'is-article', showLogo);
  }

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let typingTimer;

  function finishTyping() {
    clearInterval(typingTimer);
    for (const field of [headline, summary]) {
      const full = field.querySelector('.brief-text-full');
      if (full) field.textContent = full.textContent;
      field.classList.remove('brief-typing', 'typing-cursor');
    }
  }

  function typeCaption() {
    if (motion.matches || document.hidden || section.querySelector('[data-playback]').textContent === 'Play') return;
    const fields = [headline, summary].map(field => {
      const text = field.textContent;
      const full = document.createElement('span');
      full.className = 'brief-text-full';
      full.textContent = text;
      const ink = document.createElement('span');
      ink.className = 'brief-text-ink';
      ink.setAttribute('aria-hidden', 'true');
      field.replaceChildren(full, ink);
      return {field, ink, letters: Array.from(text)};
    });
    const total = fields.reduce((sum, item) => sum + item.letters.length, 0);
    const duration = Math.min(3000, total * 35);
    const started = performance.now();
    function tick() {
      const progress = (performance.now() - started) / duration;
      if (!total || progress >= 1) return finishTyping();
      let remaining = Math.max(1, Math.floor(total * progress));
      for (const {field, ink, letters} of fields) {
        ink.textContent = letters.slice(0, remaining).join('');
        field.classList.toggle('typing-cursor', remaining > 0 && remaining < letters.length);
        remaining = Math.max(0, remaining - letters.length);
      }
    }
    fields.forEach(({field}) => field.classList.add('brief-typing'));
    typingTimer = setInterval(tick, 32);
    tick();
  }

  motion.addEventListener('change', finishTyping);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finishTyping(); });
  section.querySelector('[data-playback]').addEventListener('click', finishTyping);

  function render(animate = false) {
    finishTyping();
    const story = stories[active];
    const date = Date.parse(story.date);
    source.textContent = [story.source, story.kind].filter(Boolean).join(' · ');
    if (briefDate) {
      briefDate.dateTime = Number.isFinite(date) ? new Date(date).toISOString() : '';
      briefDate.textContent = Number.isFinite(date) ? dateFormat.format(date) : '';
      briefDate.hidden = !Number.isFinite(date);
    }
    if (thumbDate) {
      thumbDate.dateTime = Number.isFinite(date) ? new Date(date).toISOString() : '';
      thumbDate.textContent = Number.isFinite(date) ? `Published ${dateFormat.format(date)}` : '';
    }
    headline.textContent = story.title;
    if (thumbMeta) thumbMeta.textContent = [story.source, story.kind].filter(Boolean).join(' · ');
    if (thumbHeadline) thumbHeadline.textContent = story.title;
    const storySummary = story.summary || 'Open the original story for the full update.';
    summary.textContent = storySummary;
    if (thumbSummary) thumbSummary.textContent = storySummary;
    original.href = story.url;
    if (overlayLink) overlayLink.href = story.url;
    renderThumbnail(story);
    renderCounter();
    schedulePlayback();
    typeCaption();
    if (animate) {
      slide.classList.remove('is-changing');
      void slide.offsetWidth;
      slide.classList.add('is-changing');
    }
  }

  function renderCounter() {
    counter.textContent = [active + 1, stories.length].map(value => String(value).padStart(2, '0')).join(' / ');
  }

  function advance(offset, manual = true) {
    if (manual) interacted = true;
    active = (active + offset + stories.length) % stories.length;
    render(true);
  }

  const schedulePlayback = setupGalleryPlayback(section, () => advance(1, false));
  part('prev').addEventListener('click', () => advance(-1));
  part('next').addEventListener('click', () => advance(1));
  part('controls').hidden = false;
  render();

  feed
    .then(data => {
      if (!data) return;
      const fresh = (Array.isArray(data.items) ? data.items : []).filter(item =>
        item && belongs(item) && typeof item.title === 'string' && typeof item.url === 'string' && item.url.startsWith('https://'));
      if (!fresh.length) return;
      const nextStories = [...fresh];
      const missing = picks.filter(pick => !fresh.some(story => sectors[edition] ? story.url === pick.url : story.source === pick.source));
      nextStories.push(...missing);

      if (interacted || slide.contains(document.activeElement)) {
        const current = stories[active];
        active = nextStories.findIndex(story => story.url === current.url);
        if (active < 0) {
          // Keep the displayed pick until the reader moves to another story.
          active = nextStories.findIndex(story => story.source === current.source);
          nextStories[active] = current;
          status.textContent = 'News & suggested reading';
        } else {
          status.textContent = missing.length ? 'News & suggested reading' : 'Publisher feeds';
        }
        stories = nextStories;
        renderCounter();
        return;
      }
      stories = nextStories;
      status.textContent = missing.length ? 'News & suggested reading' : 'Publisher feeds';
      render();
    })
    .catch(() => { /* Keep the labeled source picks if the feed cannot load. */ });
});
