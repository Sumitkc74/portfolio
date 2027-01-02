// Availability switches automatically on Jan 4, 2027.
document.querySelectorAll('[data-availability]').forEach((el) => {
  if (new Date() >= new Date(2027, 0, 4)) el.textContent = 'Available now';
});

// Shared project data (project-data.js) wins for demo/case-study/GitHub
// links and card screenshots, so homepage cards cannot drift from
// Quest/robot. Static hrefs/src/alt stay as the no-JS fallback.
(() => {
  const projects = window.PORTFOLIO_PROJECTS || {};
  document.querySelectorAll('[data-project][data-project-link]').forEach((el) => {
    const pr = projects[el.dataset.project];
    const url = pr && pr[el.dataset.projectLink];
    if (!url) return;
    if (el.tagName === 'A') {
      // Preserve an in-page fragment from the static href (e.g.
      // case-study.html#benchmarks-and-methodology) when the shared
      // URL has none — overwriting it dropped deep links.
      const hash = (el.getAttribute('href') || '').split('#')[1];
      el.setAttribute('href', hash && !url.includes('#') ? url + '#' + hash : url);
    }
    if (el.dataset.demoUrl) el.dataset.demoUrl = url;
    if (el.dataset.copyUrl) el.dataset.copyUrl = url;
  });
  document.querySelectorAll('img[data-project][data-project-shot]').forEach((img) => {
    const pr = projects[img.dataset.project];
    if (!pr || !pr.homeShot) return;
    img.setAttribute('src', pr.homeShot);
    if (pr.homeShotAlt) img.setAttribute('alt', pr.homeShotAlt);
    if (pr.homeShotW) img.setAttribute('width', pr.homeShotW);
    if (pr.homeShotH) img.setAttribute('height', pr.homeShotH);
    const figure = img.closest('figure[data-screenshot-url]');
    if (figure) figure.dataset.screenshotUrl = pr.homeShot;
  });
})();

// Trusted Types policy for CSP compliance
if (window.trustedTypes && trustedTypes.createPolicy) {
  trustedTypes.createPolicy('default', {
    createHTML: (string) => string,
    // Only same-origin relative script URLs (lazy chat loader below).
    createScriptURL: (string) => (/^[\w.-]+\.js(\?v=\d+)?$/.test(string) ? string : '')
  });
}

// Activate font stylesheet once loaded asynchronously
const fontStylesheet = document.getElementById('font-stylesheet');
if (fontStylesheet) {
  fontStylesheet.addEventListener('load', function () {
    this.media = 'all';
  });
}

// Mobile nav toggle
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');
if (navToggle && navLinks) {
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });

  // Close menu when clicking any nav link
  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('is-open')) {
      navLinks.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.focus();
    }
  });
}

// Scroll progress bar
const progressBar = document.getElementById('progressBar');
if (progressBar) {
  let progressTicking = false;
  window.addEventListener('scroll', () => {
    if (!progressTicking) {
      window.requestAnimationFrame(() => {
        const h = document.documentElement;
        const maxScroll = h.scrollHeight - h.clientHeight;
        const scrolled = maxScroll > 0 ? (h.scrollTop / maxScroll) * 100 : 0;
        progressBar.style.width = scrolled + '%';
        progressTicking = false;
      });
      progressTicking = true;
    }
  }, { passive: true });
}

// Stat count-up on first visibility
const statEls = document.querySelectorAll('.stat-num');
const statObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const target = parseInt(el.dataset.count, 10);
      const suffix = el.dataset.suffix || '';
      const prefix = el.dataset.prefix || '';
      const duration = 900;
      const start = performance.now();
      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = prefix + Math.round(eased * target) + suffix;
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      statObserver.unobserve(el);
    }
  });
}, { threshold: 0.5 });
statEls.forEach(el => statObserver.observe(el));

// Copy text to clipboard with button feedback
function copyLink(btn, url, announcement = 'Link copied to clipboard') {
  navigator.clipboard.writeText(url).then(() => {
    btn.classList.add('copied');
    const svg = btn.querySelector('svg');
    const original = svg.innerHTML;
    svg.innerHTML = '<path d="M20 6L9 17l-5-5"/>';
    const announcer = document.getElementById('a11y-announcer');
    if (announcer) announcer.textContent = announcement;
    setTimeout(() => {
      btn.classList.remove('copied');
      svg.innerHTML = original;
      if (announcer) announcer.textContent = '';
    }, 1500);
  });
}

// Screenshot lightbox: click or Enter/Space on any project image
// opens the full screenshot in a dialog. Esc, the close button, or
// a backdrop click closes it and returns focus to the image.
const screenshotLightbox = document.getElementById('screenshotLightbox');
if (screenshotLightbox && typeof screenshotLightbox.showModal === 'function') {
  const lightboxImg = document.getElementById('screenshotLightboxImg');
  const lightboxCaption = document.getElementById('screenshotLightboxCaption');
  const lightboxClose = document.getElementById('screenshotLightboxClose');
  let lightboxTrigger = null;

  function openLightbox(figure, trigger) {
    const img = figure.querySelector('img');
    if (!img) return;
    lightboxTrigger = trigger;
    lightboxImg.src = figure.dataset.screenshotUrl || img.currentSrc || img.src;
    lightboxImg.alt = img.alt || '';
    lightboxCaption.textContent = img.alt || '';
    screenshotLightbox.classList.toggle('is-chart', figure.classList.contains('is-chart'));
    if (!screenshotLightbox.open) screenshotLightbox.showModal();
    lightboxClose.focus();
  }

  document.querySelectorAll('figure.project-featured-media').forEach((figure) => {
    const img = figure.querySelector('img');
    if (!img) return;
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Enlarge image: ' + (img.alt || 'project screenshot'));
    img.title = 'Click to enlarge';
    figure.addEventListener('click', () => openLightbox(figure, img));
    img.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(figure, img);
      }
    });
  });

  lightboxClose.addEventListener('click', () => screenshotLightbox.close());

  // Backdrop click: clicks outside the dialog box land on the dialog itself.
  screenshotLightbox.addEventListener('click', (e) => {
    const rect = screenshotLightbox.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right ||
        e.clientY < rect.top || e.clientY > rect.bottom) {
      screenshotLightbox.close();
    }
  });

  screenshotLightbox.addEventListener('close', () => {
    if (lightboxTrigger) lightboxTrigger.focus({ preventScroll: true });
    lightboxTrigger = null;
  });
}

// Drag & touch carousel
function initCarousel(config) {
  const carousel = document.getElementById(config.carouselId);
  if (!carousel) return;
  const viewport = carousel.querySelector(config.viewportSelector);
  const track = carousel.querySelector(config.trackSelector);
  const realSlides = Array.from(track.children);
  const total = realSlides.length;

  function getMetrics() {
    if (!config.peek) return { step: 100, offset: 0, gap: 0 };
    const isMobile = window.innerWidth <= 720;
    const cellWidth = isMobile ? 79.2 : config.cellWidth;
    const gapPercent = isMobile ? 1 : 2;
    const step = cellWidth + 2 * gapPercent;
    const offset = (100 - cellWidth) / 2;
    return { step, offset, gap: gapPercent };
  }

  // Infinite loop clones (real slides at DOM 1..total)
  function sanitizeClone(clone) {
    clone.removeAttribute('id');
    clone.removeAttribute('role');
    clone.removeAttribute('aria-labelledby');
    clone.removeAttribute('aria-label');
    clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    clone.querySelectorAll('[data-expand-target]').forEach((el) => el.removeAttribute('data-expand-target'));
    clone.querySelectorAll('[data-copy-url]').forEach((el) => el.removeAttribute('data-copy-url'));
    clone.querySelectorAll('a, button, summary').forEach((el) => el.setAttribute('tabindex', '-1'));
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('inert', '');
    return clone;
  }

  const firstClone = sanitizeClone(realSlides[0].cloneNode(true));
  const lastClone = sanitizeClone(realSlides[total - 1].cloneNode(true));
  track.appendChild(firstClone);
  track.insertBefore(lastClone, track.firstChild);
  const allSlides = Array.from(track.children);

  const dotsWrap = document.getElementById(config.dotsId);
  const prevBtn = config.prevId ? document.getElementById(config.prevId) : null;
  const nextBtn = config.nextId ? document.getElementById(config.nextId) : null;
  const announcer = document.getElementById('a11y-announcer');

  let index = 1; // DOM position 1 = real slide 0
  let isDragging = false;
  let startX = 0;
  let dragDeltaPercent = 0;
  let moved = false;

  const slideNames = realSlides.map((s, i) => {
    const nameEl = s.querySelector('.project-name');
    return nameEl ? nameEl.textContent.trim() : 'Project ' + (i + 1);
  });
  realSlides.forEach((s, i) => {
    s.id = config.carouselId + '-slide-' + (i + 1);
    s.setAttribute('role', 'tabpanel');
    s.setAttribute('aria-roledescription', 'slide');
    s.setAttribute('aria-label', (i + 1) + ' of ' + total + ': ' + slideNames[i]);
    s.setAttribute('aria-labelledby', config.carouselId + '-tab-' + (i + 1));
  });
  for (let i = 0; i < total; i++) {
    const dot = document.createElement('button');
    dot.className = 'dot' + (i === 0 ? ' active' : '');
    dot.id = config.carouselId + '-tab-' + (i + 1);
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    dot.setAttribute('aria-controls', config.carouselId + '-slide-' + (i + 1));
    dot.setAttribute('aria-label', 'Show ' + slideNames[i] + ' (project ' + (i + 1) + ' of ' + total + ')');
    dot.tabIndex = i === 0 ? 0 : -1;
    dot.addEventListener('click', () => goTo(i + 1));
    dotsWrap.appendChild(dot);
  }
  // Tablist keyboard pattern: arrows/Home/End move selection and focus.
  dotsWrap.addEventListener('keydown', (e) => {
    const current = dots.indexOf(document.activeElement);
    if (current < 0) return;
    let next = null;
    if (e.key === 'ArrowRight') next = (current + 1) % total;
    else if (e.key === 'ArrowLeft') next = (current - 1 + total) % total;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = total - 1;
    if (next === null) return;
    e.preventDefault();
    e.stopPropagation(); // carousel-level arrow handler must not also fire
    goTo(next + 1);
    dots[next].focus({ preventScroll: true });
  });
  const dots = Array.from(dotsWrap.children);

  function realIndexFromDom(domIndex) {
    return ((domIndex - 1) % total + total) % total;
  }

  // Loop clones are made once at init, so copy each real slide's
  // expanded/collapsed <details> state onto its clone. Otherwise the
  // wrap-around slide shows collapsed, then jumps when it snaps back
  // to the real (expanded) slide.
  const clonePairs = [
    { clone: firstClone, real: realSlides[0] },
    { clone: lastClone, real: realSlides[total - 1] }
  ];
  function syncClones() {
    clonePairs.forEach(({ clone, real }) => {
      const realDetails = real.querySelectorAll('details');
      const cloneDetails = clone.querySelectorAll('details');
      realDetails.forEach((d, i) => {
        if (cloneDetails[i]) cloneDetails[i].open = d.open;
      });
    });
  }

  // Viewport height follows the tallest *visible* slide (active plus
  // the peeking side cards, which are centre-aligned in the track),
  // so a taller side card's bottom buttons are never clipped.
  // Growing is instant so an expanded Inside flow is never clipped
  // by the height transition; shrinking animates so the viewport
  // contracts cleanly on collapse/slide.
  function updateViewportHeight(animate) {
    const active = allSlides[index];
    if (!active) return;
    // Side cards render scaled (0.93, 0.95 on hover); 0.96 leaves a
    // small margin so their buttons stay inside the viewport.
    const visible = [
      { slide: allSlides[index - 1], scale: 0.96 },
      { slide: active, scale: 1 },
      { slide: allSlides[index + 1], scale: 0.96 }
    ];
    const targetHeight = Math.ceil(Math.max(
      ...visible.map(({ slide, scale }) => (slide ? slide.offsetHeight * scale : 0))
    ));
    const growing = targetHeight > viewport.clientHeight;
    viewport.style.transition = animate && !growing ? '' : 'none';
    viewport.style.height = targetHeight + 'px';
    if (!animate || growing) {
      viewport.offsetHeight; // Force reflow before next transition
      viewport.style.transition = '';
    }
  }

  // Expanding/collapsing any visible card resizes the viewport.
  if (window.ResizeObserver) {
    const slideObserver = new ResizeObserver((entries) => {
      entries.forEach((entry) => {
        const i = allSlides.indexOf(entry.target);
        if (i >= index - 1 && i <= index + 1) updateViewportHeight(true);
      });
    });
    allSlides.forEach((s) => slideObserver.observe(s));
  }
  // Resize the viewport in the same frame as the toggle so the flow
  // is fully visible the moment it opens, not after the observer fires.
  track.addEventListener('toggle', (e) => {
    syncClones();
    const slide = e.target.closest ? e.target.closest('.carousel-slide') : null;
    if (slide) updateViewportHeight(true);
  }, true);

  function render(animate) {
    syncClones();
    track.style.transition = animate ? '' : 'none';
    const { step, offset, gap } = getMetrics();
    const shift = -(index * step) - gap + offset;
    track.style.transform = `translateX(calc(${shift}% + ${dragDeltaPercent}%))`;
    if (!animate) {
      track.offsetHeight; // Force reflow before next transition
    }
    allSlides.forEach((s, i) => {
      const isActive = i === index;
      s.classList.toggle('active', isActive);
      if (isActive) {
        s.removeAttribute('aria-hidden');
        s.removeAttribute('inert');
      } else {
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('inert', '');
      }
    });
    updateViewportHeight(animate);
    const r = realIndexFromDom(index);
    dots.forEach((d, i) => {
      const isActive = i === r;
      d.classList.toggle('active', isActive);
      d.setAttribute('aria-selected', isActive ? 'true' : 'false');
      d.tabIndex = isActive ? 0 : -1;
    });
    if (config.onSlideChange) {
      config.onSlideChange(r, total);
    }
  }

  let isAnimating = false;
  let animTimeout = null;

  function clearAnimTimeout() {
    if (animTimeout) {
      clearTimeout(animTimeout);
      animTimeout = null;
    }
  }

  function finishAnimation() {
    clearAnimTimeout();
    if (index === 0) {
      index = total;
      render(false);
    } else if (index === total + 1) {
      index = 1;
      render(false);
    }
    isAnimating = false;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Settle a clone position (0 or total+1) back to its real slide
  // BEFORE any destination is calculated from it. Rapid prev/next
  // during the wrap transition used to compute index-1 = -1 (or
  // total+2) from the clone, landing outside the track.
  function normalizeIndex() {
    if (index === 0) index = total;
    else if (index === total + 1) index = 1;
  }

  function goToRelative(delta, announce) {
    if (isAnimating) finishAnimation();
    normalizeIndex();
    goTo(index + delta, announce);
  }

  function goTo(newIndex, announce) {
    if (isAnimating) {
      // If an animation is already queued/running, settle it immediately to avoid getting stuck
      finishAnimation();
    }
    normalizeIndex();
    // Never navigate beyond the clone boundaries.
    newIndex = Math.max(0, Math.min(total + 1, newIndex));
    const activeEl = document.activeElement;
    const focusInOutgoing = !!(allSlides[index] && activeEl && allSlides[index].contains(activeEl));
    if (newIndex !== index) {
      // Contract the outgoing card's Inside flow instead of leaving it
      // expanded and cut off by the shrinking viewport / peek area.
      const outgoing = allSlides[index];
      if (outgoing) {
        outgoing.querySelectorAll('details[open]').forEach((d) => { d.open = false; });
      }
      syncClones();
    }
    index = newIndex;
    dragDeltaPercent = 0;
    isAnimating = true;
    render(!reducedMotion.matches);
    // render() makes the outgoing slide inert, which drops focus to
    // <body> if it was inside that slide; park it on the carousel.
    if (focusInOutgoing) carousel.focus({ preventScroll: true });
    if (reducedMotion.matches) finishAnimation();

    // Guaranteed safeguard: transitions are 0.5s (500ms). If transitionend doesn't fire
    // (e.g. mobile gesture interruption, 0-delta snap, background tab, or sub-pixel edge case),
    // force-unlock after 550ms so user touches or buttons NEVER freeze.
    clearAnimTimeout();
    animTimeout = setTimeout(() => {
      finishAnimation();
    }, 550);

    if (announce !== false && announcer) {
      const r = realIndexFromDom(index);
      announcer.textContent = config.announceText(r, total, realSlides[r]);
    }
  }

  // Silent snap from decoy clone back to matching real slide
  track.addEventListener('transitionend', (e) => {
    if (e.target !== track || (e.propertyName && e.propertyName !== 'transform')) return;
    finishAnimation();
  });

  if (prevBtn) prevBtn.addEventListener('click', () => goToRelative(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => goToRelative(1));
  if (config.sidePrevId) {
    const sidePrevBtn = document.getElementById(config.sidePrevId);
    if (sidePrevBtn) sidePrevBtn.addEventListener('click', () => goToRelative(-1));
  }
  if (config.sideNextId) {
    const sideNextBtn = document.getElementById(config.sideNextId);
    if (sideNextBtn) sideNextBtn.addEventListener('click', () => goToRelative(1));
  }

  carousel.setAttribute('tabindex', '0');
  carousel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goToRelative(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goToRelative(1); }
  });

  function isInteractive(target) {
    return target.closest('a, button, summary');
  }

  // Written text: dragging there selects text (so it can be copied)
  // instead of dragging the carousel, for mouse, pen, and touch.
  // Carousel drag/swipe starts only on non-text areas (image/empty).
  function isSelectableText(target) {
    if (!target.closest('.carousel-slide')) return false;
    return !!target.closest('p, li, h3, .tag, .project-team-tag, .project-category-tag');
  }

  let startTime = 0;
  let startY = 0;
  let activePointerId = null;
  let dragStarted = false;

  // Pointer handlers live on the viewport, not the track: non-active
  // slides are inert, so they are not hit-testable and pointer events
  // over a peeking side card land on the viewport, never reaching the
  // track. Listening here makes drags starting on a side card work too.
  viewport.addEventListener('pointerdown', (e) => {
    if (isInteractive(e.target)) return;
    if (isSelectableText(e.target)) return;
    // Settle any active animation immediately so the carousel responds instantly to new touch
    if (isAnimating) {
      finishAnimation();
    }
    isDragging = true;
    dragStarted = false;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    startTime = performance.now();
    activePointerId = e.pointerId;
    // No pointer capture yet: capturing on pointerdown blocks text
    // selection. Capture starts once a real horizontal swipe begins.
  });

  viewport.addEventListener('pointermove', (e) => {
    if (!isDragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    if (!dragStarted) {
      // Wait for a clearly horizontal move; vertical moves scroll the
      // page and a stationary long-press selects text.
      if (Math.abs(deltaX) < 8 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
      dragStarted = true;
      moved = true;
      track.classList.add('dragging');
      const selection = window.getSelection && window.getSelection();
      if (selection) selection.removeAllRanges();
      try {
        track.setPointerCapture(e.pointerId);
      } catch (_) {
        // Ignored if pointer capture is unsupported or invalid
      }
    }

    const viewportWidth = viewport.getBoundingClientRect().width || 1;
    dragDeltaPercent = (deltaX / viewportWidth) * 100;
    render(false);
  });

  function endDrag(e) {
    if (!isDragging) return;
    if (activePointerId !== null && e && e.pointerId !== undefined && e.pointerId !== activePointerId) return;

    isDragging = false;
    track.classList.remove('dragging');

    if (!dragStarted) {
      // Tap / long-press / vertical scroll: never became a swipe, so
      // leave selection and slide position untouched.
      activePointerId = null;
      dragDeltaPercent = 0;
      return;
    }
    dragStarted = false;

    if (activePointerId !== null) {
      try {
        if (track.hasPointerCapture(activePointerId)) {
          track.releasePointerCapture(activePointerId);
        }
      } catch (_) {}
      activePointerId = null;
    }

    const elapsed = Math.max(1, performance.now() - startTime);
    const viewportWidth = viewport.getBoundingClientRect().width || 1;
    const pixelDistance = (dragDeltaPercent / 100) * viewportWidth;
    const velocity = Math.abs(pixelDistance) / elapsed; // px per ms

    // Thresholds: either dragged > 12% of screen OR swiped with quick flick velocity (> 0.25 px/ms)
    const isFlick = velocity > 0.25 && Math.abs(pixelDistance) > 15;
    const isSignificantDrag = Math.abs(dragDeltaPercent) >= 12;

    if (dragDeltaPercent < 0 && (isSignificantDrag || (isFlick && pixelDistance < 0))) {
      goToRelative(1);
    } else if (dragDeltaPercent > 0 && (isSignificantDrag || (isFlick && pixelDistance > 0))) {
      goToRelative(-1);
    } else {
      // Clean snap-back to current slide
      dragDeltaPercent = 0;
      isAnimating = true;
      render(true);
      clearAnimTimeout();
      animTimeout = setTimeout(() => {
        finishAnimation();
      }, 550);
    }
  }

  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);

  // Capture on the viewport (see pointerdown note): a click on a
  // peeking side card targets the viewport because the inert slide
  // is not hit-testable, so find the clicked slide geometrically
  // from its rendered rect instead of elementFromPoint. Capture +
  // stopPropagation means a side card's links/buttons/summary bring
  // it to front instead of activating; the active card is untouched.
  viewport.addEventListener('click', (e) => {
    if (moved) {
      // A drag/swipe just ended here; don't also treat it as a click.
      e.preventDefault();
      e.stopPropagation();
      moved = false;
      return;
    }
    if (config.peek) {
      const domIdx = allSlides.findIndex((s) => {
        const r = s.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right &&
               e.clientY >= r.top && e.clientY <= r.bottom;
      });
      if (domIdx === index - 1 || domIdx === index + 1) {
        e.preventDefault();
        e.stopPropagation();
        goTo(domIdx);
      }
    }
  }, true);

  // Trackpad horizontal swipe with cooldown to absorb trailing momentum
  let wheelAccum = 0;
  let cooldownUntil = 0;
  viewport.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();

    const now = performance.now();
    if (isAnimating || now < cooldownUntil) {
      wheelAccum = 0;
      return;
    }

    wheelAccum += e.deltaX;
    if (Math.abs(wheelAccum) > 60) {
      goToRelative(wheelAccum > 0 ? 1 : -1);
      wheelAccum = 0;
      cooldownUntil = now + 650;
    }
  }, { passive: false });

  window.addEventListener('resize', () => {
    render(false);
  });

  render(false);
  return { goTo, goToRelative };
}

const projectCounter = document.getElementById('carouselCounter');

initCarousel({
  carouselId: 'projectCarousel',
  viewportSelector: '.carousel-viewport',
  trackSelector: '.carousel-track',
  dotsId: 'carouselDots',
  prevId: 'carouselPrev',
  nextId: 'carouselNext',
  sidePrevId: 'carouselSidePrev',
  sideNextId: 'carouselSideNext',
  peek: true,
  cellWidth: 45,
  onSlideChange: (realIdx, total) => {
    if (projectCounter) {
      projectCounter.textContent = (realIdx + 1) + ' / ' + total;
    }
  },
  announceText: (i, total, slideEl) => {
    const nameEl = slideEl.querySelector('.project-name');
    return 'Showing project ' + (i + 1) + ' of ' + total + ': ' + (nameEl ? nameEl.textContent : '');
  }
});

// Experience card toggle (Show less / Show more on each individual card)
document.querySelectorAll('.exp-card-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const isExpanded = btn.getAttribute('aria-expanded') === 'true';
    const nextExpanded = !isExpanded;
    const card = btn.closest('.experience-card');
    const label = btn.querySelector('.exp-card-toggle-label');

    btn.setAttribute('aria-expanded', String(nextExpanded));
    if (card) {
      card.classList.toggle('is-collapsed', !nextExpanded);
      if (!nextExpanded) {
        // When collapsing, ensure the card remains nicely in view
        const rect = card.getBoundingClientRect();
        if (rect.top < 80) {
          card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }
    if (label) {
      label.textContent = nextExpanded ? 'Show less' : 'Show more';
    }
    const roleTitle = card ? card.querySelector('.exp-title') : null;
    const announcer = document.getElementById('a11y-announcer');
    if (announcer && roleTitle) {
      announcer.textContent = `${roleTitle.textContent} details ${nextExpanded ? 'expanded' : 'collapsed'}`;
    }
  });
});

// Wire up all copy buttons via data attributes instead of inline onclick
// Reveal BibTeX citation button only if project card has non-empty data-citation-url
document.querySelectorAll('[data-copy-bibtex]').forEach((btn) => {
  const card = btn.closest('[data-citation-url]');
  const citationUrl = card ? card.getAttribute('data-citation-url') : null;
  if (citationUrl && citationUrl.trim() !== '') {
    btn.removeAttribute('hidden');
  }
});
document.querySelectorAll('[data-copy-bibtex]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const bibtex = `@misc{kc2026parallaxeval,
  author = {K C, Sumit},
  title = {Parallax-Eval: Cross-Lingual English-Nepali LLM Safety Evaluation Platform},
  year = {2026},
  publisher = {GitHub},
  howpublished = {\\url{https://github.com/Sumitkc74/Parallax-Eval}}
}`;
    const textEl = btn.querySelector('.btn-text');
    const prevText = textEl ? textEl.textContent : 'BibTeX';
    navigator.clipboard.writeText(bibtex).then(() => {
      btn.classList.add('copied');
      if (textEl) textEl.textContent = 'Copied!';
      const announcer = document.getElementById('a11y-announcer');
      if (announcer) announcer.textContent = 'BibTeX citation copied to clipboard';
      setTimeout(() => {
        btn.classList.remove('copied');
        if (textEl) textEl.textContent = prevText;
        if (announcer) announcer.textContent = '';
      }, 1800);
    }).catch(() => {
      copyLink(btn, 'https://github.com/Sumitkc74/Parallax-Eval', 'Repository link copied');
    });
  });
});

document.querySelectorAll('[data-copy-url]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    copyLink(btn, btn.dataset.copyUrl, 'Project link copied to clipboard');
  });
});

document.querySelectorAll('[data-copy-email]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    copyLink(btn, btn.dataset.copyEmail, 'Email address copied to clipboard');
  });
});

// Scrollspy: Highlight active nav link on scroll
const spySections = document.querySelectorAll('section[id], header[id]');
const navItemLinks = document.querySelectorAll('.nav-links a');
if (spySections.length && navItemLinks.length && 'IntersectionObserver' in window) {
  const spyObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navItemLinks.forEach((link) => {
          link.classList.toggle('active-link', link.getAttribute('href') === `#${id}`);
        });
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  spySections.forEach((section) => spyObserver.observe(section));
}

// Floating Back to Top Button
const backToTopBtn = document.getElementById('backToTop');
if (backToTopBtn) {
  window.addEventListener('scroll', () => {
    if (window.scrollY > 400) {
      backToTopBtn.classList.add('is-visible');
    } else {
      backToTopBtn.classList.remove('is-visible');
    }
  }, { passive: true });

  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
  });
}


// Reveal section headings and cards once, with a short stagger within each group.
const revealMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !revealMotion.matches) {
  const revealSelector = '.section-eyebrow, h2.tagline, .skills-grid .skill-card, #education .card-item, .cert-item, .resume-frame, .contact-card';
  const revealElements = Array.from(document.querySelectorAll(revealSelector));
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      if (!revealMotion.matches && !el.contains(document.activeElement)) {
        const siblings = Array.from(el.parentElement.children).filter((child) => child.matches(revealSelector));
        const delay = Math.min(siblings.indexOf(el), 3) * 70;
        el.style.setProperty('--reveal-delay', delay + 'ms');
        el.classList.add('scroll-reveal');
        el.addEventListener('animationend', () => {
          el.classList.remove('scroll-reveal');
          el.style.removeProperty('--reveal-delay');
        }, { once: true });
      }
      revealObserver.unobserve(el);
    });
  }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });
  revealElements.forEach((el) => revealObserver.observe(el));

  revealMotion.addEventListener('change', (event) => {
    if (!event.matches) return;
    revealObserver.disconnect();
    revealElements.forEach((el) => {
      el.classList.remove('scroll-reveal');
      el.style.removeProperty('--reveal-delay');
    });
  });
}


// A short hello on click, Enter, or Space; no animation for reduced motion.
const pixelRobot = document.getElementById('pixelRobot');
function robotIsActive() {
  return pixelRobot && !pixelRobot.hidden && !document.hidden && !pixelRobot.classList.contains('is-paused');
}
if (pixelRobot) {
  let robotInView = true;
  function syncRobotActivity() {
    const paused = document.hidden || pixelRobot.hidden || !robotInView;
    pixelRobot.classList.toggle('is-paused', paused);
    pixelRobot.dispatchEvent(new Event('robot-activity-change'));
  }
  if ('IntersectionObserver' in window) {
    const robotVisibilityObserver = new IntersectionObserver(entries => {
      robotInView = entries[0].isIntersecting;
      syncRobotActivity();
    });
    robotVisibilityObserver.observe(pixelRobot);
  }
  new MutationObserver(syncRobotActivity).observe(pixelRobot, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', syncRobotActivity);
  syncRobotActivity();
}

if (pixelRobot) {
  let robotHelloTimer;
  pixelRobot.addEventListener('click', () => {
    clearTimeout(robotHelloTimer);
    pixelRobot.classList.remove('is-waving');
    void pixelRobot.offsetWidth;
    pixelRobot.classList.add('is-waving');
    const announcer = document.getElementById('a11y-announcer');
    if (announcer) announcer.textContent = 'The pixel robot says hello!';
    robotHelloTimer = setTimeout(() => {
      pixelRobot.classList.remove('is-waving');
      if (announcer && announcer.textContent === 'The pixel robot says hello!') announcer.textContent = '';
    }, 1200);
  });
}


// Follow a mouse pointer with small eye movements, without moving the robot.
if (pixelRobot) {
  const robotMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let robotPointerFrame = 0;
  let robotPointerX = 0;
  let robotPointerY = 0;
  const resetRobotGaze = () => {
    cancelAnimationFrame(robotPointerFrame);
    robotPointerFrame = 0;
    pixelRobot.style.removeProperty('--robot-look-x');
    pixelRobot.style.removeProperty('--robot-look-y');
  };
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || robotMotion.matches || !robotIsActive()) return;
    robotPointerX = event.clientX;
    robotPointerY = event.clientY;
    if (robotPointerFrame) return;
    robotPointerFrame = requestAnimationFrame(() => {
      robotPointerFrame = 0;
      if (robotMotion.matches || !robotIsActive()) return;
      const rect = pixelRobot.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
      const dx = robotPointerX - (rect.left + rect.width / 2);
      const dy = robotPointerY - (rect.top + rect.height / 2);
      const distance = Math.hypot(dx, dy);
      const strength = Math.min(distance / 120, 1);
      pixelRobot.style.setProperty('--robot-look-x', (distance ? dx / distance * 3 * strength : 0) + 'px');
      pixelRobot.style.setProperty('--robot-look-y', (distance ? dy / distance * 2 * strength : 0) + 'px');
    });
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', resetRobotGaze);
  window.addEventListener('blur', resetRobotGaze);
  robotMotion.addEventListener('change', resetRobotGaze);
  pixelRobot.addEventListener('robot-activity-change', () => {
    if (!robotIsActive()) resetRobotGaze();
  });
}


// Start at the original hero position, then run after the scrolling page.
if (pixelRobot) {
  const companionMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const companionHero = pixelRobot.closest('.hero');
  let companionFrame = 0;
  let companionLastTime = 0;
  let companionY = 0;
  let companionX = 0;

  function updateCompanion(now) {
    companionFrame = 0;
    if (document.hidden) {
      companionLastTime = 0;
      return;
    }
    if (pixelRobot.hidden || companionMotion.matches) {
      pixelRobot.classList.remove('is-companion', 'is-walking', 'is-running-up');
      pixelRobot.style.removeProperty('--robot-walk-x');
      pixelRobot.style.removeProperty('--robot-walk-y');
      companionY = 0;
      companionX = 0;
      companionLastTime = 0;
      return;
    }
    const dt = companionLastTime ? Math.min(now - companionLastTime, 50) : 16;
    companionLastTime = now;
    const originY = companionHero.getBoundingClientRect().top + window.scrollY + pixelRobot.offsetTop;
    const targetY = Math.max(0, window.scrollY + Math.min(originY, window.innerHeight * 0.35) - originY);
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const progress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    // Stay near the original lane, moving slightly outward rather than over text.
    const heroRect = companionHero.getBoundingClientRect();
    const rightSpace = Math.max(0, window.innerWidth - heroRect.right - 12);
    const targetX = Math.min(28, rightSpace * 0.4) * Math.min(window.scrollY / 160, 1);
    const distanceY = targetY - companionY;
    const distanceX = targetX - companionX;
    const catchUp = 1 - Math.exp(-dt / 200);
    companionY += distanceY * catchUp;
    companionX += distanceX * catchUp;
    const running = Math.abs(distanceY) > 0.75 || Math.abs(distanceX) > 0.5;
    if (!running) {
      companionY = targetY;
      companionX = targetX;
    }
    pixelRobot.classList.add('is-companion');
    pixelRobot.classList.toggle('is-walking', running);
    pixelRobot.classList.toggle('is-running-up', running && distanceY < 0);
    pixelRobot.style.setProperty('--robot-walk-x', companionX + 'px');
    pixelRobot.style.setProperty('--robot-walk-y', companionY + 'px');
    positionRobotSpeech();
    if (typeof updateRobotDarkTheme === 'function') updateRobotDarkTheme();
    pixelRobot.style.setProperty('--robot-lean', distanceY >= 0 ? '3deg' : '-3deg');
    pixelRobot.style.setProperty('--robot-stride', Math.abs(distanceY) > 40 ? '0.26s' : '0.36s');
    if (running) companionFrame = requestAnimationFrame(updateCompanion);
    else companionLastTime = 0;
  }
  function scheduleCompanion() {
    if (document.hidden || pixelRobot.hidden) return;
    if (!companionFrame) companionFrame = requestAnimationFrame(updateCompanion);
  }
  pixelRobot.addEventListener('robot-activity-change', () => {
    if (document.hidden || pixelRobot.hidden) {
      cancelAnimationFrame(companionFrame);
      companionFrame = 0;
      companionLastTime = 0;
    } else {
      scheduleCompanion();
    }
  });
  window.addEventListener('scroll', scheduleCompanion, { passive: true });
  window.addEventListener('resize', scheduleCompanion, { passive: true });
  companionMotion.addEventListener('change', scheduleCompanion);
  pixelRobot.addEventListener('robot-restored', () => {
    const originY = companionHero.getBoundingClientRect().top + window.scrollY + pixelRobot.offsetTop;
    companionY = Math.max(0, window.scrollY + Math.min(originY, window.innerHeight * 0.35) - originY);
    companionLastTime = 0;
    scheduleCompanion();
  });
  scheduleCompanion();
}


// Short section hints, shown once per section during this visit.
const robotSpeech = document.getElementById('robotSpeech');
const robotSpeechText = document.getElementById('robotSpeechText');
const robotSpeechClose = document.getElementById('robotSpeechClose');
const robotRemove = document.getElementById('robotRemove');
const robotRestore = document.getElementById('robotRestore');
function positionRobotSpeech() {
  if (!pixelRobot || pixelRobot.hidden) return;
  const rect = pixelRobot.getBoundingClientRect();
  if (robotRemove && !robotRemove.hidden) {
    robotRemove.style.left = Math.max(8, Math.min(rect.right - 16, window.innerWidth - 36)) + 'px';
    robotRemove.style.top = Math.max(68, Math.min(rect.top - 12, window.innerHeight - 36)) + 'px';
  }
  if (!robotSpeech || robotSpeech.hidden) return;
  const width = robotSpeech.offsetWidth;
  const height = robotSpeech.offsetHeight;
  robotSpeech.style.left = Math.max(12, Math.min(rect.left - width - 10, window.innerWidth - width - 12)) + 'px';
  robotSpeech.style.top = Math.max(72, Math.min(rect.top, window.innerHeight - height - 12)) + 'px';
}
if (pixelRobot && robotSpeech && robotSpeechText && robotSpeechClose) {
  const hints = {
    experience: "Here's where I've put my skills to work.",
    projects: 'Click a walkthrough to see how it works.',
    skills: "Here's what I build with.",
    education: 'The learning behind the projects.',
    certifications: 'Click a credential to verify it.',
    resume: 'Want a copy? Download my resume.',
    contact: "Let's build something together."
  };
  const hintSections = Array.from(document.querySelectorAll('section[id]')).filter(el => hints[el.id]);
  let hintsOff = false;
  try { hintsOff = localStorage.getItem('robotHintsOff') === '1'; } catch (e) { /* private mode */ }
  let hintTimer;
  let robotRemoveTimer;
  let hintScrollTimer;
  let currentHint = '';
  function hideRobotSpeech() {
    clearTimeout(hintTimer);
    robotSpeech.hidden = true;
  }
  robotSpeechClose.addEventListener('click', () => {
    hintsOff = true;
    try { localStorage.setItem('robotHintsOff', '1'); } catch (e) { /* private mode */ }
    hideRobotSpeech();
    pixelRobot.focus({ preventScroll: true });
  });
  robotSpeech.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      hideRobotSpeech();
      pixelRobot.focus({ preventScroll: true });
    }
  });
  function checkRobotSection() {
    if (pixelRobot.hidden || robotSpeech.contains(document.activeElement)) return;
    const probe = window.innerHeight * 0.45;
    const section = hintSections.find(el => {
      const rect = el.getBoundingClientRect();
      return rect.top <= probe && rect.bottom > probe;
    });
    const sectionId = section ? section.id : '';
    if (sectionId === currentHint) return;
    currentHint = sectionId;
    hideRobotSpeech();
    // Automatic speech bubbles are off by default at every width:
    // the bubble only appears when the visitor clicks the robot.
  }
  pixelRobot.addEventListener('click', () => {
    clearTimeout(hintTimer);
    robotSpeechText.textContent = hints[currentHint] || 'Hello! Explore my projects, or scroll to see what I build.';
    robotSpeech.hidden = false;
    if (robotRemove) {
      clearTimeout(robotRemoveTimer);
      robotRemove.hidden = false;
      robotRemoveTimer = setTimeout(() => {
        // Keep it visible while the robot chat is open (portfolio-chat.js
        // moves it inside the modal dialog); it hides when the chat closes.
        const chat = document.getElementById('portfolioChat');
        if (!chat || !chat.open) robotRemove.hidden = true;
      }, 3000);
    }
    positionRobotSpeech();
    hintTimer = setTimeout(hideRobotSpeech, 3000);
  });
  function updateRobotDarkTheme() {
    if (!pixelRobot || pixelRobot.hidden) return;
    const rect = pixelRobot.getBoundingClientRect();
    const probeY = rect.top + rect.height * 0.5;
    const darkSections = document.querySelectorAll('.experience-bg, .navy-section, .contact-section, footer');
    let isOverDark = false;
    for (const sec of darkSections) {
      const sRect = sec.getBoundingClientRect();
      if (sRect.top <= probeY && sRect.bottom >= probeY) {
        isOverDark = true;
        break;
      }
    }
    pixelRobot.classList.toggle('on-dark', isOverDark);
    if (robotRemove && !robotRemove.hidden) robotRemove.classList.toggle('on-dark', isOverDark);
  }

  function updateRobotRestoreTheme() {
    if (!robotRestore || robotRestore.hidden) return;
    const probeY = window.innerHeight * 0.5;
    const darkSections = document.querySelectorAll('.experience-bg, .navy-section, .contact-section, footer');
    let isOverDark = false;
    for (const sec of darkSections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom >= probeY) {
        isOverDark = true;
        break;
      }
    }
    robotRestore.classList.toggle('on-dark', isOverDark);
  }

  if (robotRemove) {
    robotRemove.addEventListener('click', () => {
      clearTimeout(robotRemoveTimer);
      hideRobotSpeech();
      pixelRobot.hidden = true;
      robotRemove.hidden = true;
      if (robotRestore) {
        robotRestore.hidden = false;
        updateRobotRestoreTheme();
      }
      pixelRobot.classList.remove('is-walking', 'is-waving');
      const main = document.getElementById('main');
      if (main) main.focus({ preventScroll: true });
    });
  }
  if (robotRestore) {
    robotRestore.addEventListener('click', () => {
      pixelRobot.hidden = false;
      robotRestore.hidden = true;
      updateRobotDarkTheme();
      pixelRobot.dispatchEvent(new Event('robot-restored'));
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        pixelRobot.scrollIntoView({ block: 'center', behavior: 'auto' });
      }
      requestAnimationFrame(() => {
        pixelRobot.click();
        robotSpeechText.textContent = "I'm back!";
        positionRobotSpeech();
        pixelRobot.focus({ preventScroll: true });
      });
    });
  }
  window.addEventListener('scroll', () => {
    positionRobotSpeech();
    updateRobotRestoreTheme();
    updateRobotDarkTheme();
    clearTimeout(hintScrollTimer);
    hintScrollTimer = setTimeout(checkRobotSection, 120);
  }, { passive: true });
  window.addEventListener('resize', () => {
    positionRobotSpeech();
    updateRobotRestoreTheme();
    updateRobotDarkTheme();
  }, { passive: true });
  checkRobotSection();
  updateRobotRestoreTheme();
  updateRobotDarkTheme();
}

// Reveal optional project demo links and screenshot slots only if non-empty URL is provided
document.querySelectorAll('[data-demo-url]').forEach((el) => {
  const url = el.getAttribute('data-demo-url');
  if (url && url.trim() !== '') {
    el.removeAttribute('hidden');
    el.setAttribute('href', url);
  }
});

document.querySelectorAll('[data-screenshot-url]').forEach((el) => {
  const url = el.getAttribute('data-screenshot-url');
  if (url && url.trim() !== '') {
    el.removeAttribute('hidden');
    const img = el.querySelector('img');
    if (img && !img.getAttribute('src')) img.src = url;
  }
});

// PDF Preview: embed only on desktop, hide if browser PDF preview is unsupported or errors
const resumeEmbed = document.getElementById('resumePdfEmbed');
const resumePreviewDesktop = document.getElementById('resumePreviewDesktop');
if (resumeEmbed && resumePreviewDesktop) {
  if (navigator.pdfViewerEnabled === false) {
    resumePreviewDesktop.style.display = 'none';
  }
  resumeEmbed.addEventListener('error', () => {
    resumePreviewDesktop.style.display = 'none';
  });
}


// Contact form inline validation and submission handling
const contactForm = document.querySelector('.contact-form');
if (contactForm) {
  const nameInput = document.getElementById('contact-name');
  const emailInput = document.getElementById('contact-email');
  const messageInput = document.getElementById('contact-message');
  const honeyInput = contactForm.querySelector('input[name="_honey"]');
  const nameError = document.getElementById('nameError');
  const emailError = document.getElementById('emailError');
  const messageError = document.getElementById('messageError');
  const consentInput = document.getElementById('contact-consent');
  const consentError = document.getElementById('consentError');
  const statusEl = document.getElementById('formStatus');
  const submitBtn = contactForm.querySelector('button[type="submit"]');

  function clearError(input, errorEl) {
    if (input) input.classList.remove('has-error');
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.classList.remove('is-visible');
    }
  }

  function setError(input, errorEl, message) {
    if (input) input.classList.add('has-error');
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.add('is-visible');
    }
  }

  if (nameInput) nameInput.addEventListener('input', () => clearError(nameInput, nameError));
  if (emailInput) emailInput.addEventListener('input', () => clearError(emailInput, emailError));
  if (messageInput) messageInput.addEventListener('input', () => clearError(messageInput, messageError));
  if (consentInput) consentInput.addEventListener('change', () => clearError(consentInput, consentError));

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();

    if (statusEl) {
      statusEl.textContent = '';
      statusEl.className = 'form-status';
    }

    let isValid = true;
    const nameVal = nameInput ? nameInput.value.trim() : '';
    const emailVal = emailInput ? emailInput.value.trim() : '';
    const messageVal = messageInput ? messageInput.value.trim() : '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!nameVal) {
      setError(nameInput, nameError, 'Please enter your name.');
      isValid = false;
    } else {
      clearError(nameInput, nameError);
    }

    if (!emailVal) {
      setError(emailInput, emailError, 'Please enter your email address.');
      isValid = false;
    } else if (!emailRegex.test(emailVal)) {
      setError(emailInput, emailError, 'Please enter a valid email address.');
      isValid = false;
    } else {
      clearError(emailInput, emailError);
    }

    if (!messageVal) {
      setError(messageInput, messageError, 'Please enter your message.');
      isValid = false;
    } else if (messageVal.length < 5) {
      setError(messageInput, messageError, 'Message must be at least 5 characters long.');
      isValid = false;
    } else {
      clearError(messageInput, messageError);
    }

    if (!consentInput || !consentInput.checked) {
      setError(consentInput, consentError, 'Please confirm you understand how your message is sent.');
      isValid = false;
    } else {
      clearError(consentInput, consentError);
    }

    if (!isValid) {
      if (statusEl) {
        statusEl.textContent = 'Please fill out all required fields correctly.';
        statusEl.className = 'form-status is-error';
      }
      return;
    }

    // Honeypot spam check
    if (honeyInput && honeyInput.value) {
      if (statusEl) {
        statusEl.textContent = 'Thank you! Your message has been sent.';
        statusEl.className = 'form-status is-success';
      }
      contactForm.reset();
      return;
    }

    if (window.location.protocol === 'file:') {
      if (statusEl) {
        statusEl.textContent = 'Note: Direct submissions require live hosting. Please use the email button above in local preview.';
        statusEl.className = 'form-status is-error';
      }
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (statusEl) {
      statusEl.textContent = 'Sending message...';
      statusEl.className = 'form-status';
    }

    const formData = new FormData(contactForm);
    fetch('https://formsubmit.co/ajax/sumitkc74@gmail.com', {
      method: 'POST',
      headers: {
        'Accept': 'application/json'
      },
      body: formData
    })
      .then((res) => {
        if (!res.ok) throw new Error('Network response was not ok');
        return res.json();
      })
      .then((data) => {
        if (data.success === 'true' || data.success === true) {
          if (statusEl) {
            statusEl.textContent = 'Thank you! Your message has been sent successfully.';
            statusEl.className = 'form-status is-success';
          }
          contactForm.reset();
        } else {
          throw new Error(data.message || 'Submission error');
        }
      })
      .catch(() => {
        if (statusEl) {
          statusEl.textContent = 'Something went wrong. Please try again or reach out at sumitkc74@gmail.com.';
          statusEl.className = 'form-status is-error';
        }
      })
      .finally(() => {
        if (submitBtn) submitBtn.disabled = false;
      });
  });
}

// Graceful image fallbacks for certification badges and meta pill logos
document.querySelectorAll('.cert-badge, .pill-logo').forEach((img) => {
  const triggerFallback = () => {
    img.hidden = true;
    const fallback = img.parentElement ? img.parentElement.querySelector('.cert-badge-fallback, .pill-fallback-icon') : null;
    if (fallback) fallback.hidden = false;
  };

  if (img.complete && img.naturalWidth === 0 && img.src) {
    triggerFallback();
  } else {
    img.addEventListener('error', triggerFallback);
  }
});


// Featured cards are equal height while collapsed. Desktop grid
// stretch handles the two-column row; this equalises the stacked
// mobile layout too, and keeps the closed neighbour at that same
// height (top-aligned, stationary) when a walkthrough opens.
document.querySelectorAll('.featured-projects-grid').forEach((grid) => {
  let baseline = null; // Map card -> {offset, row} from the all-closed state
  const cards = () => [...grid.querySelectorAll(':scope > .project-card')];
  let measuring = false;
  function equalize() {
    // Measure every card's collapsed height at the current width,
    // even while a walkthrough is open (resize-while-expanded used
    // to keep a stale min-height). Toggling closed+open in the same
    // synchronous block never paints, so nothing flickers.
    const flows = cards().map((c) => c.querySelector('.meal-flow'));
    const wasOpen = flows.map((f) => f && f.open);
    measuring = true;
    flows.forEach((f) => { if (f) f.open = false; });
    cards().forEach((c) => { c.style.minHeight = ''; });
    const tallest = Math.max(...cards().map((c) => c.getBoundingClientRect().height));
    flows.forEach((f, i) => { if (f) f.open = wasOpen[i]; });
    measuring = false;
    cards().forEach((c, i) => { c.style.minHeight = wasOpen[i] ? '' : tallest + 'px'; });
  }
  function captureBaseline() {
    const boxes = cards().map((c) => ({ c, r: c.getBoundingClientRect() }));
    baseline = new Map();
    let row = 0;
    boxes.forEach((b) => {
      if (baseline.has(b.c)) return;
      const mates = boxes.filter((o) => o.r.top < b.r.bottom - 4 && o.r.bottom > b.r.top + 4);
      const rowTop = Math.min(...mates.map((o) => o.r.top));
      mates.forEach((o) => baseline.set(o.c, { offset: Math.round(o.r.top - rowTop), row }));
      row += 1;
    });
  }
  grid.querySelectorAll('.meal-flow > summary').forEach((summary) => {
    summary.addEventListener('click', () => {
      if (!grid.querySelector('.meal-flow[open]')) captureBaseline();
    });
  });
  grid.querySelectorAll('.meal-flow').forEach((flow) => {
    flow.addEventListener('toggle', () => {
      if (measuring) return;
      equalize();
      const openCards = cards().filter((c) => c.querySelector('.meal-flow[open]'));
      if (!openCards.length || !baseline) {
        cards().forEach((c) => { c.style.marginTop = ''; });
        if (!openCards.length) baseline = null;
        return;
      }
      const openRows = new Set(openCards.map((c) => baseline.get(c)?.row));
      cards().forEach((c) => {
        const b = baseline.get(c);
        const pin = b && openRows.has(b.row) && !openCards.includes(c) && b.offset > 0;
        c.style.marginTop = pin ? b.offset + 'px' : '';
      });
    });
  });
  let resizeTimer;
  window.addEventListener('resize', () => {
    baseline = null;
    cards().forEach((c) => { c.style.marginTop = ''; });
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(equalize, 120);
  });
  equalize();
  if (document.fonts?.ready) document.fonts.ready.then(equalize);
  grid.querySelectorAll('img').forEach((img) => {
    if (!img.complete) img.addEventListener('load', equalize, { once: true });
  });
});

// Lazy-load the robot chat (28KB) on first robot interaction, or when the
// browser is idle well after load, so it stays off the first-paint path.
// The first robot click still opens the chat once the file arrives.
(() => {
  const robot = document.getElementById('pixelRobot');
  if (!robot) return;
  let loading = false;
  let ready = false;
  let pendingOpen = false;
  function loadChat() {
    if (loading || ready) return;
    loading = true;
    const script = document.createElement('script');
    script.src = 'portfolio-chat.js?v=20261231';
    script.onload = () => {
      loading = false;
      ready = true;
      if (pendingOpen && window.openPortfolioChat) {
        pendingOpen = false;
        window.openPortfolioChat();
      }
    };
    script.onerror = () => {
      loading = false;
      pendingOpen = false;
      script.remove();
      const speech = document.getElementById('robotSpeech');
      const text = document.getElementById('robotSpeechText');
      if (speech && text) {
        text.textContent = "Chat couldn't load. Tap the robot to try again.";
        speech.hidden = false;
      }
    };
    document.body.appendChild(script);
  }
  robot.addEventListener('click', (event) => {
    if (!ready && event.isTrusted) { pendingOpen = true; loadChat(); }
  }, true);
  robot.addEventListener('pointerenter', loadChat);
  robot.addEventListener('focus', loadChat);
  window.addEventListener('load', () => {
    setTimeout(() => {
      if ('requestIdleCallback' in window) requestIdleCallback(loadChat, { timeout: 2000 });
      else loadChat();
    }, 8000);
  });
})();

document.querySelectorAll('[data-current-year]').forEach(e=>e.textContent=new Date().getFullYear());
