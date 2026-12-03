/**
 * mobile-ui.js
 * 1. Desktop: sidebar "wave float" on scroll (spring physics)
 * 2. Mobile : FAB navigation panel (dark glass + smoke aurora)
 */
(function () {
  'use strict';

  /* ═══════════════════════════════════════════════════════
     PART A — Desktop sidebar scroll-wave effect
     Applies a spring-based translateY to the sticky sidebar
     that reacts to scroll velocity and decays to zero.
  ═══════════════════════════════════════════════════════ */
  function initSidebarWave() {
    var sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;

    var lastY      = window.scrollY;
    var velocity   = 0;   // current spring displacement (px)
    var targetVel  = 0;   // target fed by scroll events

    var MAX_OFFSET  = 10;   // max px displacement
    var SCROLL_GAIN = 0.12; // instantaneous: 10px ÷ ~83px/frame fast scroll
    var SPRING_K    = 0.16; // spring stiffness — faster tracking
    var FRICTION    = 0.72; // friction per frame — faster spring-back

    function onScroll() {
      var dy = window.scrollY - lastY;
      lastY  = window.scrollY;
      // Instantaneous proportional mapping — slow scroll = small offset
      var instant = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, dy * SCROLL_GAIN));
      // Blend smoothly to avoid jarring jumps
      targetVel = targetVel * 0.45 + instant * 0.55;
    }

    function tick() {
      velocity  += (targetVel - velocity) * SPRING_K;
      targetVel *= FRICTION;

      sidebar.style.transform = 'translateY(' + velocity.toFixed(2) + 'px)';

      if (Math.abs(velocity) > 1.5) {
        sidebar.classList.add('is-floating');
      } else {
        sidebar.classList.remove('is-floating');
      }

      requestAnimationFrame(tick);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    requestAnimationFrame(tick);
  }

  /* ═══════════════════════════════════════════════════════
     PART B — Mobile FAB navigation
  ═══════════════════════════════════════════════════════ */
  var SVG_MENU  = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="17" x2="21" y2="17"/></svg>';
  var SVG_CLOSE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>';

  var fab      = null;
  var panel    = null;
  var overlay  = null;
  var isOpen   = false;
  var isMobile = false;

  function buildFAB() {
    var navEl     = document.querySelector('nav');
    var sidebarEl = document.querySelector('.sidebar');
    if (!navEl && !sidebarEl) return false;

    overlay = document.createElement('div');
    overlay.className = 'm-overlay';
    document.body.appendChild(overlay);

    panel = document.createElement('div');
    panel.className = 'm-panel';

    if (navEl) {
      var pNav = document.createElement('div');
      pNav.className = 'm-panel-nav';
      pNav.innerHTML = navEl.innerHTML;
      panel.appendChild(pNav);
    }

    if (sidebarEl) {
      var pSecTitle = document.createElement('div');
      pSecTitle.className = 'm-panel-sec-title';
      pSecTitle.textContent = '本章小节';
      panel.appendChild(pSecTitle);

      var pSecs = document.createElement('div');
      pSecs.className = 'm-panel-secs';
      var ul = sidebarEl.querySelector('ul');
      if (ul) pSecs.appendChild(ul.cloneNode(true));
      panel.appendChild(pSecs);
    }

    document.body.appendChild(panel);

    fab = document.createElement('button');
    fab.className = 'm-fab';
    fab.setAttribute('aria-label', '打开导航');

    /* Icon span — updated independently so wisp spans are never nuked */
    var iconSpan = document.createElement('span');
    iconSpan.className = 'm-fab-icon';
    iconSpan.style.cssText = 'position:relative;z-index:1;display:flex;align-items:center;justify-content:center;';
    iconSpan.innerHTML = SVG_MENU;
    fab._iconSpan = iconSpan;
    fab.appendChild(iconSpan);

    /* ══════════════════════════════════════════════════════
       Smoke wisps — rAF-driven ribbons
       Each wisp is an absolutely-positioned span whose x/y is
       computed every frame. When a ribbon fully exits the
       circle it RESPAWNS with entirely new random parameters
       (colour, speed, direction, height, vertical position,
       sway frequency) — so no two passes ever look the same.
       ══════════════════════════════════════════════════════ */
    var PALETTE = [
      '#6366f1', '#0ea5e9', '#10b981', '#f59e0b',
      '#ef4444', '#8b5cf6', '#f97316', '#06b6d4'
    ];
    var HOLDER_SIZE = 52;    /* px, matches FAB */

    function rnd(min, max) { return min + Math.random() * (max - min); }
    function pick(arr)      { return arr[Math.floor(Math.random() * arr.length)]; }

    var wispHolder = document.createElement('span');
    wispHolder.style.cssText =
      'position:absolute;inset:0;overflow:hidden;' +
      'border-radius:50%;pointer-events:none;';
    fab.appendChild(wispHolder);

    /* Wisp object: { el, x, y, vx, W, H, baseTop, swayAmp, swayFreq,
                     phase, lean, opacity, fading } */
    var wisps = [];

    function spawnWisp(initial) {
      var el = document.createElement('span');
      el.className = 'wisp';

      var W = Math.round(rnd(130, 190));      /* long ribbon */
      var H = Math.round(rnd(5, 13));
      var ltr = Math.random() > 0.5;

      var wisp = {
        el: el,
        W: W, H: H,
        ltr: ltr,
        /* speed: px per second — wide spread for visible difference */
        vx: (ltr ? 1 : -1) * rnd(18, 70),
        /* start off-screen (just outside the circle edge) */
        x: ltr ? -W : HOLDER_SIZE,
        /* vertical anchor: cover the WHOLE circle, 2%-85% */
        topPct: rnd(2, 85),
        /* sine sway params — new each respawn */
        swayAmp:  rnd(2, 5),
        swayFreq: rnd(0.6, 2.2),
        phase:    rnd(0, Math.PI * 2),
        leanMax:  rnd(5, 18),
        /* opacity fade tracking */
        bornAt: 0,
        age: 0,
        life: 0,           /* set when exiting */
        dying: false,
        opacity: 0
      };

      el.style.color  = pick(PALETTE);
      el.style.width  = W + 'px';
      el.style.height = H + 'px';
      el.style.top    = wisp.topPct + '%';
      el.style.opacity = '0';
      wispHolder.appendChild(el);
      wisps.push(wisp);

      if (initial) {
        /* First spawn: pretend already partway through so ribbons
           are visible immediately instead of all starting off-screen */
        wisp.x = ltr ? rnd(-W, HOLDER_SIZE * 0.7)
                     : rnd(0, HOLDER_SIZE + W * 0.3);
      }
      return wisp;
    }

    /* Track how much horizontal room a ribbon has to travel.
       Exit threshold: fully past the opposite edge. */
    function wispOutOfBounds(w) {
      if (w.ltr) return w.x > HOLDER_SIZE;
      return w.x + w.W < 0;
    }

    var lastTime = null;
    function wispFrame(ts) {
      if (lastTime === null) lastTime = ts;
      var dt = Math.min((ts - lastTime) / 1000, 0.05); /* clamp 50ms */
      lastTime = ts;

      for (var i = 0; i < wisps.length; i++) {
        var w = wisps[i];
        w.age += dt;
        w.x  += w.vx * dt;

        /* progress across the visible window, 0..1 */
        var span = HOLDER_SIZE + w.W;
        var prog = w.ltr
          ? (w.x + w.W) / span
          : (HOLDER_SIZE - w.x) / span;
        prog = Math.max(0, Math.min(1, prog));

        /* sine sway + lean, phase advances with time */
        w.phase += w.swayFreq * Math.PI * 2 * dt;
        var y    = Math.sin(w.phase) * w.swayAmp;
        var lean = Math.sin(prog * Math.PI) * w.leanMax * (w.ltr ? 1 : -1);

        /* opacity: fade in 0-0.1, hold, fade out 0.9-1 */
        var op;
        if (prog < 0.1)      op = prog / 0.1;
        else if (prog > 0.9) op = (1 - prog) / 0.1;
        else                 op = 1;
        w.opacity = op * 0.85;

        w.el.style.opacity   = w.opacity.toFixed(3);
        w.el.style.transform =
          'translate(' + w.x.toFixed(1) + 'px,' +
                         (y + 0).toFixed(1) + 'px)' +
          ' skewX(' + lean.toFixed(1) + 'deg)';

        /* Respawn when fully out of bounds */
        if (wispOutOfBounds(w)) {
          w.el.remove();
          wisps.splice(i, 1);
          i--;
          spawnWisp(false);
          /* slight random respawn delay: don't spawn immediately */
          var spawned = wisps[wisps.length - 1];
          if (spawned && Math.random() < 0.5) {
            /* 50% chance: hold it just off-screen for a pause */
            spawned.vx *= 1; /* keep speed, it starts off-screen anyway */
          }
        }
      }

      requestAnimationFrame(wispFrame);
    }

    /* Create initial population, then run */
    for (var wi = 0; wi < 5; wi++) spawnWisp(true);
    requestAnimationFrame(wispFrame);

    document.body.appendChild(fab);

    fab.addEventListener('click', function (e) {
      e.stopPropagation();
      isOpen ? closePanel() : openPanel();
    });
    overlay.addEventListener('click', closePanel);
    panel.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== panel) {
        if (t.tagName === 'A' &&
            !t.classList.contains('sep') &&
            t.getAttribute('href') &&
            t.getAttribute('href') !== '#') {
          closePanel();
          return;
        }
        t = t.parentElement;
      }
    });

    return true;
  }

  function showFAB() {
    if (!fab) return;
    fab.style.display = 'flex';
    overlay.classList.add('is-visible');
    panel.classList.add('is-visible');
  }

  function hideFAB() {
    if (!fab) return;
    closePanel();
    fab.style.display = 'none';
    overlay.classList.remove('is-visible', 'is-open');
    panel.classList.remove('is-visible', 'is-open');
  }

  function openPanel() {
    isOpen = true;
    fab.setAttribute('aria-label', '关闭导航');
    fab._iconSpan.innerHTML = SVG_CLOSE;
    fab.classList.add('is-open');
    panel.classList.add('is-open');
    overlay.classList.add('is-open');
  }

  function closePanel() {
    if (!isOpen) return;
    isOpen = false;
    fab.setAttribute('aria-label', '打开导航');
    fab._iconSpan.innerHTML = SVG_MENU;
    fab.classList.remove('is-open');
    panel.classList.remove('is-open');
    overlay.classList.remove('is-open');
  }

  function checkViewport() {
    var mobile = window.innerWidth <= 768;
    if (mobile === isMobile) return;
    isMobile = mobile;
    if (mobile) {
      if (!fab && !buildFAB()) return;
      showFAB();
    } else {
      hideFAB();
    }
  }

  /* ═══════════════════════════════════════════════════════
     Init
  ═══════════════════════════════════════════════════════ */
  function init() {
    if (window.innerWidth > 768) {
      initSidebarWave();
    }
    checkViewport();
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(checkViewport, 80);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
