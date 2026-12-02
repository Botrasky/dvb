// Each gallery owns its timer and playback preference.
export function setupGalleryPlayback(section, advance) {
  const button = section.querySelector('[data-playback]');
  const region = section.querySelector('[aria-live]');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = !motion.matches;
  let hovering = false;
  let timer;

  function schedule() {
    window.clearTimeout(timer);
    const readingLink = section.contains(document.activeElement) && document.activeElement.matches('a');
    const running = enabled && !document.hidden && !hovering && !readingLink;
    button.textContent = enabled ? 'Pause' : 'Play';
    region.setAttribute('aria-live', running ? 'off' : 'polite');
    if (running) {
      timer = window.setTimeout(() => {
        advance();
        schedule();
      }, 10000);
    }
  }
  button.addEventListener('click', () => {
    enabled = !enabled;
    schedule();
  });
  section.addEventListener('pointerenter', event => {
    hovering = event.pointerType === 'mouse';
    schedule();
  });
  section.addEventListener('pointerleave', () => {
    hovering = false;
    schedule();
  });
  section.addEventListener('focusin', schedule);
  section.addEventListener('focusout', () => queueMicrotask(schedule));
  section.addEventListener('click', schedule);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => {
    enabled = !motion.matches;
    schedule();
  });
  schedule();
  return schedule;
}
