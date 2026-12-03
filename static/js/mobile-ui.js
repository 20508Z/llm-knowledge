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

    /* ── Inject wisp keyframe styles ─────────────────────── */
    var wispStyleEl = document.createElement('style');
    document.head.appendChild(wispStyleEl);

    var PALETTE = [
      '#6366f1', '#0ea5e9', '#10b981', '#f59e0b',
      '#ef4444', '#8b5cf6', '#f97316', '#06b6d4'
    ];
    var WISP_COUNT  = 5;
    var HOLDER_SIZE = 52;   /* px — matches FAB width/height */

    function rnd(min, max) { return min + Math.random() * (max - min); }

    var wispHolder = document.createElement('span');
    wispHolder.style.cssText =
      'position:absolute;inset:0;overflow:hidden;' +
      'border-radius:50%;pointer-events:none;';

    var kfCSS = '';

    for (var w = 0; w < WISP_COUNT; w++) {
      /* Geometry — longer than holder so circle clips the ends */
      var W = Math.round(rnd(62, 78));
      var H = Math.round(rnd(6, 12));

      /* Direction */
      var ltr    = Math.random() > 0.5;
      var startX = ltr ? -W : HOLDER_SIZE;
      var endX   = ltr ? HOLDER_SIZE : -W;

      /* ── Per-wisp keyframes: ribbon flow, no scaling ──
         translateX progresses linearly (fixed speed per wisp),
         translateY sways like a slow sine, skewX leans gently
         into the travel direction. NO scaleY — height stays
         constant, so the ribbon never squishes or stretches. */

      var STEPS = 7;
      var swayAmp  = rnd(2, 4.5);      /* px vertical sway amplitude */
      var swayFreq = rnd(1.2, 2.6);    /* sine cycles across the run */
      var leanMax  = rnd(6, 16);       /* deg skew amplitude */
      var kfName = 'mWisp' + w + '_' + Date.now();
      var kf = '@keyframes ' + kfName + ' {\n';

      for (var s = 0; s <= STEPS; s++) {
        var t  = s / STEPS;
        var x  = startX + (endX - startX) * t;
        /* Sine sway — smooth, continuous, no bounce */
        var y  = Math.sin(t * Math.PI * 2 * swayFreq) * swayAmp;
        /* Lean: more lean mid-flight, zero at the ends */
        var lean = Math.sin(t * Math.PI) * leanMax * (ltr ? 1 : -1);
        var op;
        if (s === 0 || s === STEPS) {
          op = 0;
        } else if (s === 1 || s === STEPS - 1) {
          op = 0.75;
        } else {
          op = 0.85;
        }
        kf += '  ' + (t * 100).toFixed(1) + '% {' +
              'opacity:' + op + ';' +
              'transform:translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' +
                        ' skewX(' + lean.toFixed(1) + 'deg);}\n';
      }
      kf += '}\n';
      kfCSS += kf;

      /* Build span */
      var wsp = document.createElement('span');
      wsp.className = 'wisp';
      wsp.style.color  = PALETTE[w % PALETTE.length];
      wsp.style.width  = W + 'px';
      wsp.style.height = H + 'px';
      wsp.style.top    = rnd(12, 62).toFixed(1) + '%';
      /* Speed: varied durations give each ribbon its own pace.
         Wider spread (5-17s) means clearly different speeds. */
      var dur   = rnd(5, 17).toFixed(2);
      var delay = rnd(0, 10).toFixed(2);
      wsp.style.animation = kfName + ' ' + dur + 's ease-in-out ' + delay + 's infinite';
      wispHolder.appendChild(wsp);
    }

    wispStyleEl.textContent = kfCSS;
    fab.appendChild(wispHolder);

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
