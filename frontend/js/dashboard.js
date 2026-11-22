import Carousel from 'bootstrap/js/dist/carousel';

(() => {
  const labs = document.querySelector('.mission-carousel');
  if (labs) {
    const cards = [...labs.querySelectorAll('.mission-feature')];
    const stack = labs.querySelector('.mission-slides');
    const controls = labs.querySelector('.mission-carousel-controls');
    const position = labs.querySelector('.mission-position');
    const bootstrapCarousel = new Carousel(labs, {
      interval: false,
      keyboard: false,
      pause: false,
      ride: false,
      touch: false,
      wrap: true,
    });
    let activeLab = 0;
    controls.hidden = false;
    position.textContent = `1 / ${cards.length}`;
    const playback = controls.querySelector('.mission-playback');
    let paused = false;
    let rotationTimer;
    function scheduleRotation() {
      clearTimeout(rotationTimer);
      rotationTimer = setTimeout(() => {
        bootstrapCarousel.next();
        scheduleRotation();
      }, 10000);
    }
    function rotateLabs() {
        if (paused) return;
        const outgoing = cards[activeLab];
        const step = 1;
        const before = new Map(cards.map(card => {
          card.getAnimations().forEach(animation => animation.cancel());
          return [card, card.getBoundingClientRect().top];
        }));
        cards[activeLab].classList.remove('is-current');
        activeLab = (activeLab + step + cards.length) % cards.length;
        cards[activeLab].classList.add('is-current');
        cards.forEach((_, offset) => {
          stack.append(cards[(activeLab + offset) % cards.length]);
        });
        cards.forEach(card => {
          const distance = before.get(card) - card.getBoundingClientRect().top;
          const frames = card === outgoing
            ? [
                { transform: `translateY(${distance}px) scale(1)`, opacity: 1 },
                { transform: `translateX(-46%) translateY(${distance * .72}px) scale(.98)`, opacity: .56, offset: .24 },
                { transform: 'translateX(-115%) translateY(0) scale(.96)', opacity: 0, offset: .42 },
                { transform: 'translateX(12%) translateY(0) scale(.97)', opacity: 0, offset: .72 },
                { transform: 'translateX(0) translateY(0) scale(1)', opacity: 1 },
              ]
            : [
                { transform: `translateY(${distance}px) scale(.985)`, opacity: .86 },
                { transform: `translateY(${distance}px) scale(.985)`, opacity: .86, offset: .42 },
                { transform: 'translateY(-4px) scale(1.01)', opacity: 1, offset: .88 },
                { transform: 'translateY(0) scale(1)', opacity: 1 },
              ];
          card.animate(frames, { duration: 960, easing: 'cubic-bezier(.22,.8,.26,1)', fill: 'both' });
        });
        position.textContent = `${activeLab + 1} / ${cards.length}`;
    }
    labs.addEventListener('slide.bs.carousel', rotateLabs);
    playback.addEventListener('click', () => {
      paused = !paused;
      playback.textContent = paused ? 'Resume' : 'Pause';
      if (paused) bootstrapCarousel.pause();
      if (!paused) scheduleRotation();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !paused) scheduleRotation();
    });
    scheduleRotation();
  }

  document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
  const slide = document.getElementById('brief-slide');
  if (!slide) return;

  const picks = [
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
  ];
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
  ]);
  const thumb = document.getElementById('brief-thumb');
  const thumbLabel = document.getElementById('brief-thumb-label');
  const thumbImage = document.getElementById('brief-thumb-image');
  const thumbMeta = document.getElementById('brief-thumb-meta');
  const thumbHeadline = document.getElementById('brief-thumb-headline');
  const thumbSummary = document.getElementById('brief-thumb-summary');
  const thumbDate = document.getElementById('brief-thumb-date');
  const source = document.getElementById('brief-source');
  const sourceMark = document.getElementById('brief-source-mark');
  const sourceLogo = sourceMark?.querySelector('img');
  const briefDate = document.getElementById('brief-date');
  const headline = thumbHeadline;
  const summary = thumbSummary;
  const original = document.getElementById('brief-link');
  const overlayLink = document.getElementById('brief-thumb-link');
  const counter = document.getElementById('brief-counter');
  const status = document.getElementById('brief-state');
  const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  let stories = picks;
  let active = 0;
  let interacted = false;
  let timer = null;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // The brief is an active news surface. Keep it independent from the site's
  // entrance-motion toggle so a page-level motion preference cannot silently
  // disable typing and feed rotation. Browser-level reduced motion still wins.
  const motionEnabled = () => !reducedMotion.matches;
  let playing = motionEnabled() && !document.hidden;
  let typingVersion = 0;

  function renderThumbnail(story) {
    const [style, label, logo, badgeLogo, badgeLabel] = publishers.get(story.source) || ['unknown', 'Security news', '', ''];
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

  function render(animate = false) {
    stopTyping();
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
    if (playing) typeStory();
    if (animate) {
      slide.classList.remove('is-changing');
      void slide.offsetWidth;
      slide.classList.add('is-changing');
    }
  }

  function renderCounter() {
    counter.textContent = [active + 1, stories.length].map(value => String(value).padStart(2, '0')).join(' / ');
  }

  function advance(offset) {
    interacted = true;
    active = (active + offset + stories.length) % stories.length;
    render(true);
  }

  function stopTyping() {
    clearTimeout(timer);
    timer = null;
    typingVersion++;
    [headline, summary].forEach(el => {
      if (el.dataset.fullText !== undefined) {
        el.textContent = el.dataset.fullText;
        delete el.dataset.fullText;
      }
      el.classList.remove('brief-typing');
    });
  }

  function updatePlayback() {
    slide.setAttribute('aria-live', playing ? 'off' : 'polite');
  }

  function typeStory() {
    updatePlayback();
    const version = typingVersion;
    const fields = [headline, summary].map(el => {
      const full = el.textContent;
      el.dataset.fullText = full;
      el.classList.add('brief-typing');
      const layout = document.createElement('span');
      layout.className = 'brief-text-full';
      layout.textContent = full;
      const ink = document.createElement('span');
      ink.className = 'brief-text-ink';
      ink.setAttribute('aria-hidden', 'true');
      el.replaceChildren(layout, ink);
      const chars = typeof Intl.Segmenter === 'function'
        ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(full)].map(part => part.segment)
        : Array.from(full);
      return { el, ink, chars };
    });
    let field = 0, cursor = 0;
    function tick() {
      if (!playing || version !== typingVersion) return;
      const current = fields[field];
      cursor = Math.min(cursor + 1, current.chars.length);
      current.ink.textContent = current.chars.slice(0, cursor).join('');
      if (cursor < current.chars.length) {
        timer = setTimeout(tick, 62);
      } else if (++field < fields.length) {
        cursor = 0;
        timer = setTimeout(tick, 180);
      } else {
        stopTyping();
        // Keep the completed story readable before moving to another publisher.
        timer = setTimeout(() => {
          const currentSource = stories[active].source;
          let offset = 1;
          while (offset < stories.length && stories[(active + offset) % stories.length].source === currentSource) offset++;
          advance(offset);
        }, 4500);
      }
    }
    tick();
  }

  reducedMotion.addEventListener('change', () => {
    if (motionEnabled()) { playing = true; render(); }
    else { stopTyping(); playing = false; }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopTyping();
      playing = false;
      return;
    }
    if (!playing && motionEnabled()) {
      playing = true;
      render();
    }
  });
  document.getElementById('brief-prev').addEventListener('click', () => advance(-1));
  document.getElementById('brief-next').addEventListener('click', () => advance(1));
  document.getElementById('brief-controls').hidden = false;
  render();

  fetch('/api/security-brief/', { signal: AbortSignal.timeout(7000) })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      if (!data) return;
      const fresh = (Array.isArray(data.items) ? data.items : []).filter(item =>
        item && typeof item.title === 'string' && typeof item.url === 'string' && item.url.startsWith('https://'));
      if (!fresh.length) return;
      const nextStories = [...fresh];
      const missing = picks.filter(pick => !fresh.some(story => story.source === pick.source));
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
})();
