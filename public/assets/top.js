'use strict';

(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  async function initHero() {
    const hero = document.querySelector('.hero');
    if (!hero || !Element.prototype.animate) return;
    const phones = new Map([...hero.querySelectorAll('.hero__phone img')].map(phone => [phone.dataset.heroScene, phone]));
    const candidates = [...hero.querySelectorAll('.hero__photo')].map(photo => ({
      photo,
      phone: phones.get(photo.dataset.heroScene),
    })).filter(scene => scene.phone);
    const results = await Promise.allSettled(candidates.map(async scene => {
      await Promise.all([scene.photo.decode(), scene.phone.decode()]);
      return scene;
    }));
    const scenes = results.filter(result => result.status === 'fulfilled').map(result => result.value);
    if (!scenes.length) return;

    function setSceneClass({ photo, phone }, className, enabled) {
      photo.classList.toggle(className, enabled);
      phone.classList.toggle(className, enabled);
    }

    const firstScene = scenes[0];
    if (!firstScene.photo.classList.contains('is-current') || !firstScene.phone.classList.contains('is-current')) {
      hero.querySelectorAll('[data-hero-scene].is-current').forEach(image => image.classList.remove('is-current'));
      setSceneClass(firstScene, 'is-current', true);
    }
    if (scenes.length === 1) return;

    let current = 0;
    let incoming;
    let animations = [];

    function syncPlayback() {
      for (const animation of animations) {
        if (animation.playState === 'finished') continue;
        if (document.hidden) animation.pause();
        else animation.play();
      }
    }

    function resetAnimations() {
      if (incoming) setSceneClass(incoming, 'is-incoming', false);
      incoming = undefined;
      animations.forEach(animation => animation.cancel());
      animations = [];
    }

    function startScene() {
      const next = (current + 1) % scenes.length;
      const outgoing = scenes[current];
      incoming = scenes[next];
      const settings = getComputedStyle(hero);
      const duration = Number(settings.getPropertyValue('--hero-zoom-ms'));
      const progress = Math.min(1, Math.max(.01, Number(settings.getPropertyValue('--hero-switch-progress'))));
      const scale = settings.getPropertyValue('--hero-zoom-scale').trim();
      const hold = Number(settings.getPropertyValue('--hero-hold-ms'));
      const zoom = outgoing.photo.animate([
        { transform: 'scale(1)' },
        { transform: `scale(${scale})` },
      ], {
        duration,
        delay: hold,
        endDelay: duration * (progress - 1),
        easing: settings.getPropertyValue('--hero-zoom-easing').trim(),
        fill: 'both',
      });

      const fadeTiming = {
        delay: hold + duration * progress,
        duration: Number(settings.getPropertyValue('--hero-fade-ms')),
        easing: settings.getPropertyValue('--hero-fade-easing').trim(),
        fill: 'both',
      };
      const fadeIn = [{ opacity: 0 }, { opacity: 1 }];
      const incomingPhoto = incoming.photo.animate(fadeIn, fadeTiming);
      const incomingPhone = incoming.phone.animate(fadeIn, fadeTiming);
      const outgoingPhone = outgoing.phone.animate([{ opacity: 1 }, { opacity: 0 }], fadeTiming);
      setSceneClass(incoming, 'is-incoming', true);
      animations = [zoom, incomingPhoto, incomingPhone, outgoingPhone];
      syncPlayback();
      incomingPhoto.finished.then(() => {
        if (!animations.includes(incomingPhoto)) return;
        setSceneClass(outgoing, 'is-current', false);
        setSceneClass(incoming, 'is-current', true);
        current = next;
        resetAnimations();
        startScene();
      }, () => {});
    }

    function updateMotionPreference() {
      if (reducedMotion.matches) {
        resetAnimations();
        if (current !== 0) {
          setSceneClass(scenes[current], 'is-current', false);
          current = 0;
          setSceneClass(firstScene, 'is-current', true);
        }
      } else if (!animations.length) {
        startScene();
      }
    }

    document.addEventListener('visibilitychange', syncPlayback);
    reducedMotion.addEventListener('change', updateMotionPreference);
    updateMotionPreference();
  }

  function initUsePanels() {
    const usesGrid = document.querySelector('.uses__grid');
    if (!usesGrid) return;
    const useCards = [...usesGrid.querySelectorAll('.use')];
    const useHover = matchMedia('(min-width: 901px) and (any-hover: hover)');
    let hoveredUse;
    let selectedUse;

    function updateUsePanels() {
      const expanded = hoveredUse ?? selectedUse;
      if (expanded) usesGrid.dataset.active = expanded.dataset.use;
      else delete usesGrid.dataset.active;

      for (const card of useCards) {
        const open = card === expanded;
        card.querySelector('.use__trigger').setAttribute('aria-expanded', open);
        card.querySelector('.use__details').setAttribute('aria-hidden', !open);
      }
    }

    for (const card of useCards) {
      const trigger = card.querySelector('.use__trigger');
      trigger.disabled = false;
      trigger.addEventListener('click', () => {
        hoveredUse = undefined;
        selectedUse = selectedUse === card ? undefined : card;
        updateUsePanels();
      });
      card.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse' && useHover.matches) {
          hoveredUse = card;
          updateUsePanels();
        }
      });
    }

    function clearUseHover() {
      hoveredUse = undefined;
      updateUsePanels();
    }

    usesGrid.addEventListener('pointerleave', clearUseHover);
    useHover.addEventListener('change', clearUseHover);
    usesGrid.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        selectedUse = undefined;
        clearUseHover();
      }
    });
    updateUsePanels();
    usesGrid.classList.add('is-interactive');
  }

  function initConceptCarousel() {
    const concept = document.querySelector('.concept-carousel');
    if (!concept) return;
    const conceptImages = concept.querySelector('.concept-carousel__set');
    const duplicate = conceptImages.cloneNode(true);
    duplicate.setAttribute('aria-hidden', 'true');
    conceptImages.after(duplicate);
    concept.classList.add('is-looping');

    const pause = concept.querySelector('.concept-carousel__pause');
    pause.hidden = false;
    pause.addEventListener('click', () => {
      const paused = concept.classList.toggle('is-paused');
      pause.textContent = paused ? '写真の動きを再開' : '写真の動きを停止';
    });
  }

  function enableMouseDrag(viewport, onRelease) {
    if (!viewport) return;
    let drag;

    viewport.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, offset: viewport.scrollLeft };
    });

    viewport.addEventListener('pointermove', (event) => {
      if (event.pointerId !== drag?.id) return;
      const distance = event.clientX - drag.x;
      if (!viewport.hasPointerCapture(event.pointerId)) {
        if (Math.abs(distance) < 6) return;
        viewport.setPointerCapture(event.pointerId);
        viewport.classList.add('is-dragging');
      }
      viewport.scrollLeft = drag.offset - distance;
    });

    function finishDrag(event) {
      if (event.pointerId !== drag?.id) return;
      const moved = viewport.classList.contains('is-dragging');
      const { x, offset } = drag;
      drag = undefined;
      viewport.classList.remove('is-dragging');
      if (moved) onRelease?.(offset, event.type === 'pointerup' ? event.clientX - x : 0);
    }

    viewport.addEventListener('pointerup', finishDrag);
    viewport.addEventListener('pointercancel', finishDrag);
    viewport.addEventListener('lostpointercapture', finishDrag);
    viewport.addEventListener('pointerleave', (event) => {
      if (!viewport.hasPointerCapture(event.pointerId)) finishDrag(event);
    });
  }


  function initFlow() {
    const flow = document.querySelector('.flow__viewport');
    const pagination = document.querySelector('.flow__pagination');
    if (!flow || !pagination) return;
    const steps = [...flow.querySelectorAll('.flow__step')];
    if (!steps.length) return;
    const stepButtons = steps.map((step, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `手順${index + 1}`);
      button.setAttribute('aria-controls', step.id);
      button.addEventListener('click', () => scrollToStep(index));
      return button;
    });
    const lastStep = stepButtons.length - 1;
    let activeStep = 0;

    function stepAt(offset) {
      return Math.min(lastStep, Math.max(0, Math.round(offset / Math.max(1, flow.clientWidth))));
    }

    function scrollToStep(index) {
      const step = Math.min(lastStep, Math.max(0, index));
      flow.scrollTo({
        left: step * flow.clientWidth,
        behavior: reducedMotion.matches ? 'instant' : 'smooth',
      });
    }

    stepButtons[0].setAttribute('aria-current', 'step');
    pagination.append(...stepButtons);
    pagination.hidden = false;

    flow.addEventListener('scroll', () => {
      const step = stepAt(flow.scrollLeft);
      if (step === activeStep) return;
      stepButtons[activeStep].removeAttribute('aria-current');
      stepButtons[step].setAttribute('aria-current', 'step');
      activeStep = step;
    }, { passive: true });

    flow.addEventListener('keydown', (event) => {
      const targets = { ArrowLeft: activeStep - 1, ArrowRight: activeStep + 1, Home: 0, End: lastStep };
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      scrollToStep(targets[event.key]);
    });

    enableMouseDrag(flow, (offset, distance) => {
      const start = stepAt(offset);
      scrollToStep(start + (Math.abs(distance) > 42 ? -Math.sign(distance) : 0));
    });

    let wheelDistance = 0;
    let wheelHandled = false;
    let wheelIdle;

    flow.addEventListener('wheel', (event) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;

      const direction = Math.sign(event.deltaY);
      if (!wheelHandled && ((direction < 0 && activeStep === 0) || (direction > 0 && activeStep === lastStep))) return;
      if (!event.cancelable) return;

      event.preventDefault();
      clearTimeout(wheelIdle);
      wheelIdle = setTimeout(() => {
        wheelDistance = 0;
        wheelHandled = false;
      }, 160);

      if (wheelHandled) return;
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? flow.clientHeight : 1;
      wheelDistance += event.deltaY * multiplier;
      if (Math.abs(wheelDistance) < 32) return;

      wheelHandled = true;
      scrollToStep(activeStep + Math.sign(wheelDistance));
    }, { passive: false });
  }

  initHero();
  initConceptCarousel();
  initUsePanels();
  enableMouseDrag(document.querySelector('.features__viewport'));
  initFlow();
})();
