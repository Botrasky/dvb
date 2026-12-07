import catalog from '../src/lib/discovery.json';

let youtubeReady;
function loadYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeReady) return youtubeReady;
  youtubeReady = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    const timeout = setTimeout(() => reject(new Error('Player unavailable')), 12000);
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout);
      previous?.();
      resolve(window.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      clearTimeout(timeout);
      reject(new Error('Player unavailable'));
    };
    document.head.append(script);
  });
  return youtubeReady;
}

document.querySelectorAll('[data-discovery]').forEach(section => {
  const part = name => section.querySelector('[data-' + name + ']');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const videoCard = section.dataset.mode === 'videos';
  const hoverPointer = matchMedia('(hover: hover) and (pointer: fine)');
  function mixItems(stories) {
    if (videoCard) {
      const videos = [...new Map(stories.filter(item => item.category === 'videos')
        .map(item => [item.videoId, item])).values()];
      for (let i = videos.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [videos[i], videos[j]] = [videos[j], videos[i]];
      }
      return videos;
    }
    const groups = ['videos', 'industry', 'podcasts', 'labs'].map(category =>
      stories.filter(story => story.category === category &&
        (section.dataset.mode === 'videos' ? story.category === 'videos' : story.category !== 'videos')));
    return Array.from({ length: Math.max(...groups.map(group => group.length)) },
      (_, index) => groups.map(group => group[index]).filter(Boolean)).flat();
  }
  const rejected = new Set();
  try { for (const id of JSON.parse(sessionStorage.getItem('zeus-rejected-videos') || '[]')) rejected.add(id); } catch {}
  const allowed = item => item.category !== 'videos' || (/^[\w-]{11}$/.test(item.videoId || '') && !rejected.has(item.videoId) && !item.url.includes('/shorts/') && item.preview?.status !== 'unavailable' && item.preview?.landscape !== false);
  let allItems = mixItems(catalog.items.filter(allowed));
  let category = 'all';
  let items = allItems;
  let active = 0;
  let automatic = !videoCard && !motion.matches;
  let visible = false;
  let muted = true;
  let player;
  let playerReady = false;
  let playerLoading = false;
  let failed = false;
  let generation = 0;
  let timer;
  let videoTimer;
  let loadTimer;

  const eligible = () => visible && !document.hidden && automatic;
  const videoId = () => /^[\w-]{11}$/.test(items[active]?.videoId || '') ? items[active].videoId : '';
  const safeUrl = url => {
    try {
      const parsed = new URL(url, location.origin);
      return parsed.protocol === 'https:' || parsed.origin === location.origin ? parsed.href : '';
    } catch { return ''; }
  };

  function clearPlayback() {
    clearTimeout(timer);
    clearTimeout(loadTimer);
    clearInterval(videoTimer);
  }

  function stopPlayer() {
    playerReady = false;
    playerLoading = false;
    player?.destroy();
    player = undefined;
    part('player').replaceChildren();
    delete part('media').dataset.playerError;
    part('player').hidden = true;
    part('sound').hidden = true;
    part('media').dataset.previewState = 'poster';
  }

  function rejectVideo() {
    const id = videoId();
    if (!id) return;
    rejected.add(id);
    try { sessionStorage.setItem('zeus-rejected-videos', JSON.stringify([...rejected])); } catch {}
    allItems = allItems.filter(allowed);
    items = items.filter(allowed);
    active = items.length ? active % items.length : 0;
    render();
  }

  function fallback(message) {
    clearPlayback();
    stopPlayer();
    failed = true;
    part('media').dataset.previewState = 'poster';
    part('status').textContent = message;
    schedule();
  }

  function showPlayer(state) {
    part('player').hidden = false;
    part('media').dataset.previewState = state;
    part('sound').hidden = false;
  }

  function armPreview() {
    clearInterval(videoTimer);
    videoTimer = setInterval(() => {
      if (eligible() && playerReady && player.getCurrentTime() >= 10) advance(1);
    }, 250);
  }

  function requestPlay() {
    showPlayer('ready');
    muted ? player.mute() : player.unMute();
    player.playVideo();
  }

  async function startVideo() {
    if (playerLoading || player || failed || !eligible()) return;
    playerLoading = true;
    part('media').dataset.previewState = 'loading';
    try {
      const YT = await loadYouTube();
      playerLoading = false;
      if (!eligible()) {
        part('media').dataset.previewState = 'poster';
        return;
      }
      // One iframe per card, reused when the visitor changes videos.
      const frame = document.createElement('iframe');
      const params = new URLSearchParams({
        enablejsapi: '1',
        playsinline: '1',
        controls: '0',
        rel: '0',
        iv_load_policy: '3',
        modestbranding: '1',
        origin: location.origin,
        autoplay: '0',
      });
      frame.src = 'https://www.youtube-nocookie.com/embed/' + videoId() + '?' + params;
      frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.title = items[active].title;
      part('player').replaceChildren(frame);
      showPlayer('loading');
      loadTimer = setTimeout(() => {
        part('status').textContent = 'Player is taking longer to load. Try its Play button or watch on YouTube.';
      }, 12000);
      player = new YT.Player(frame, {
        events: {
          onReady(event) {
            if (event.target !== player) return;
            clearTimeout(loadTimer);
            event.target.getIframe().title = items[active].title;
            playerReady = true;
            event.target.cueVideoById({ videoId: videoId(), startSeconds: 0 });
            part('media').dataset.previewState = 'ready';
            if (eligible()) requestPlay();
            else event.target.pauseVideo();
          },
          onStateChange(event) {
            if (event.target !== player || !playerReady) return;
            clearInterval(videoTimer);
            if (event.data === YT.PlayerState.PLAYING) {
              if (!eligible()) return event.target.pauseVideo();
              showPlayer('playing');
              part('status').textContent = '10-second preview';
              armPreview();
            } else if (event.data === YT.PlayerState.ENDED && eligible()) {
              advance(1);
            } else if (event.data === YT.PlayerState.PAUSED) {
              part('media').dataset.previewState = eligible() ? 'ready' : 'poster';
            }
          },
          onAutoplayBlocked(event) {
            if (event.target !== player) return;
            automatic = false;
            showPlayer('ready');
            part('pause').textContent = 'Play';
            part('status').textContent = 'Press Play to preview.';
          },
          onError(event) {
            if (event.target !== player) return;
            part('media').dataset.playerError = String(event.data);
            if ([100, 101, 150].includes(event.data)) rejectVideo();
            else fallback(event.data === 153
              ? 'Player identification failed. Watch on YouTube.'
              : 'Preview unavailable. Watch on YouTube.');
          },
        },
      });
    } catch {
      youtubeReady = undefined;
      playerLoading = false;
      fallback('Player could not load. Watch on YouTube.');
    }
  }

  function schedule() {
    clearTimeout(timer);
    if (!eligible() || !items.length) return;
    if (videoId() && !failed) {
      if (playerReady) {
        requestPlay();
      }
      else startVideo();
      return;
    }
    timer = setTimeout(() => advance(1), 10000);
  }

  function syncPlayback() {
    part('pause').textContent = automatic ? 'Pause' : 'Play';
    if (!eligible()) {
      clearPlayback();
      if (playerReady) player.pauseVideo();
      if (videoCard) part('media').dataset.previewState = 'poster';
      return;
    }
    schedule();
  }

  function render() {
    generation++;
    clearPlayback();
    if (playerReady) player.pauseVideo();
    failed = false;
    const story = items[active];
    section.querySelector('.discovery-story').hidden = !story;
    for (const name of ['next', 'prev', 'pause']) part(name).disabled = !story;
    if (!story) {
      part('counter').textContent = 'No playable previews available';
      return;
    }
    part('source').textContent = story.source;
    part('domain').textContent = new URL(story.url).hostname.replace(/^www\./, '');
    part('kind').textContent = story.kind;
    part('title').textContent = story.title;
    part('summary').textContent = story.summary || '';
    part('summary').hidden = !story.summary;
    part('link').href = story.url;
    part('link').textContent = { videos: 'Watch on YouTube', podcasts: 'Listen to episode', labs: 'Explore labs', industry: 'Read original source' }[story.category];
    const date = new Date(story.date);
    const validDate = Number.isFinite(date.getTime());
    part('date').textContent = validDate ? new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date) : '';
    part('date').dateTime = validDate ? date.toISOString() : '';
    part('status').textContent = '';
    part('counter').textContent = (active + 1) + ' / ' + items.length;
    const logo = part('logo');
    logo.hidden = !story.logo;
    logo.onerror = () => { logo.hidden = true; };
    if (story.logo) logo.src = safeUrl(story.logo);
    else logo.removeAttribute('src');
    const image = part('image');
    image.hidden = !story.image;
    image.style.objectFit = story.imageFit || 'contain';
    image.onload = null;
    image.onerror = () => {
      if (story.logo && image.src !== safeUrl(story.logo)) {
        image.src = safeUrl(story.logo);
      } else {
        image.hidden = true;
        part('media').hidden = !videoId();
      }
    };
    if (story.image) image.src = safeUrl(story.image);
    else image.removeAttribute('src');
    // YouTube supplies a larger original for many videos; retain the feed thumbnail if absent.
    if (videoId()) {
      const current = generation;
      const highResolution = new Image();
      highResolution.onload = () => {
        if (current === generation && highResolution.naturalWidth >= 640) image.src = highResolution.src;
      };
      highResolution.src = 'https://i.ytimg.com/vi/' + videoId() + '/maxresdefault.jpg';
    }
    part('media').hidden = !story.image && !videoId();
    delete part('media').dataset.playerError;
    if (playerReady && videoId()) {
      player.getIframe().title = story.title;
      player.cueVideoById({ videoId: videoId(), startSeconds: 0 });
    }
    syncPlayback();
  }

  function advance(offset) {
    if (!items.length) return;
    active = (active + offset + items.length) % items.length;
    render();
  }

  section.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    category = button.dataset.filter;
    items = allItems.filter(item => category === 'all' || item.category === category);
    active = 0;
    section.querySelectorAll('[data-filter]').forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
    render();
  }));
  part('next').addEventListener('click', () => advance(1));
  part('prev').addEventListener('click', () => advance(-1));
  function startPlayback() {
    automatic = true;
    if (failed) render();
    else syncPlayback();
  }
  part('pause').addEventListener('click', () => {
    if (!automatic) startPlayback();
    else {
      automatic = false;
      syncPlayback();
    }
  });
  if (videoCard) {
    section.addEventListener('pointerenter', () => {
      if (hoverPointer.matches && !motion.matches) startPlayback();
    });
    section.addEventListener('pointerleave', () => {
      if (!hoverPointer.matches) return;
      automatic = false;
      syncPlayback();
    });
  }
  part('sound').addEventListener('click', () => {
    muted = !muted;
    if (playerReady) muted ? player.mute() : player.unMute();
    part('sound').setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
    part('sound').title = muted ? 'Unmute' : 'Mute';
    part('sound').setAttribute('aria-pressed', String(!muted));
  });
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.5;
    syncPlayback();
  }, { threshold: [0, 0.5] }).observe(part('media'));
  document.addEventListener('visibilitychange', syncPlayback);
  motion.addEventListener('change', () => { automatic = !videoCard && !motion.matches; syncPlayback(); });
  render();

  fetch('/api/discovery/', { signal: AbortSignal.timeout(7000) })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      const fresh = (data?.items || []).filter(item =>
        catalog.sources.some(source => source.name === item.source && source.category === item.category) &&
        typeof item.title === 'string' && safeUrl(item.url).startsWith('https://'));
      if (!fresh.length) return;
      const current = fresh.find(item => item.url === items[active]?.url) || items[active];
      const updatedSources = new Set(fresh.map(item => item.category + ':' + item.source));
      allItems = mixItems([...catalog.items.filter(item => !updatedSources.has(item.category + ':' + item.source)), ...fresh].filter(allowed));
      items = allItems.filter(item => category === 'all' || item.category === category);
      active = current ? items.findIndex(item => item.url === current.url && item.category === current.category) : -1;
      if (active < 0) {
        if (current && allowed(current)) items.unshift(current);
        active = 0;
        render();
      }
      if (!items.length) return;
      part('counter').textContent = (active + 1) + ' / ' + items.length;
    })
    .catch(() => { /* Keep the verified source snapshots when a feed is unavailable. */ });
});
