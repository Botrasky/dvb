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
})();
