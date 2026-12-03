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

    /* ── Smoke wisps (inside circular clip) ───────────────
       Each wisp: random colour from palette, random vertical
       position, random animation delay/duration, random LTR/RTL
       so colours appear in slow succession, never all at once.  */
    var PALETTE = [
      '#6366f1', '#0ea5e9', '#10b981', '#f59e0b',
      '#ef4444', '#8b5cf6', '#f97316', '#06b6d4'
    ];
    var WISP_COUNT = 5;
    var wispHolder = document.createElement('span');
    wispHolder.style.cssText =
      'position:absolute;inset:0;overflow:hidden;' +
      'border-radius:50%;pointer-events:none;';
    for (var w = 0; w < WISP_COUNT; w++) {
      var wsp = document.createElement('span');
      wsp.className = 'wisp';
      wsp.style.color = PALETTE[w % PALETTE.length];
      /* Varied width and height for organic variety */
      wsp.style.width  = (24 + Math.random() * 18).toFixed(0) + 'px';
      wsp.style.height = (5  + Math.random() *  8).toFixed(0) + 'px';
      /* Random vertical position within the ball (avoid edges) */
      wsp.style.top = (12 + Math.random() * 60) + '%';
      /* Randomly go LTR or RTL */
      var dir = Math.random() > 0.5 ? 'mWispLTR' : 'mWispRTL';
      /* Stagger delays so wisps appear at different times */
      var delay    = (Math.random() * 7).toFixed(2);
      var duration = (6 + Math.random() * 4).toFixed(2);
      wsp.style.animation = dir + ' ' + duration + 's ease-in-out ' + delay + 's infinite';
      wispHolder.appendChild(wsp);
    }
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
