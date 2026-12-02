'use strict';

if ('ResizeObserver' in window && CSS.supports('overflow', 'clip')) {
  const track = document.querySelector('.concept-story-track');
  const readingArea = track.querySelector('.concept-story__viewport');
  const copy = readingArea.querySelector('.concept-story__copy');
  let travel = 0;
  let frame = 0;
  let offset;

  function updateReadingPosition() {
    frame = 0;
    const nextOffset = Math.min(travel, Math.max(0, -track.getBoundingClientRect().top));
    if (nextOffset === offset) return;
    offset = nextOffset;
    track.style.setProperty('--concept-offset', `${offset}px`);
  }

  function scheduleReadingPosition() {
    if (!frame) frame = requestAnimationFrame(updateReadingPosition);
  }

  function measureReadingDistance() {
    const nextTravel = Math.max(0, copy.getBoundingClientRect().height - readingArea.getBoundingClientRect().height);
    if (nextTravel !== travel) {
      travel = nextTravel;
      track.style.setProperty('--concept-travel', `${travel}px`);
    }
    scheduleReadingPosition();
  }

  track.classList.add('is-scroll-linked');
  measureReadingDistance();

  const readingResize = new ResizeObserver(measureReadingDistance);
  readingResize.observe(copy);
  readingResize.observe(readingArea);
  window.addEventListener('scroll', scheduleReadingPosition, { passive: true });
  window.addEventListener('pageshow', scheduleReadingPosition);
}
