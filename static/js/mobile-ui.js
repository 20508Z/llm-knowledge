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

    /* ── Canvas ribbon engine ────────────────────────────────
       A canvas fills the entire FAB circle. Each frame:
       1. Clear with a semi-transparent dark fill (creates trails)
       2. Draw each ribbon as a bezier stroke with per-ribbon colour
       3. Composite a glass-sphere gradient on top (depth + specular)
       4. The SVG icon floats above on a separate z-index span
    ────────────────────────────────────────────────────────── */
    var SZ = 52;              /* canvas & FAB size in CSS px */
    var DPR = Math.min(window.devicePixelRatio || 1, 2);
    var CSZ = SZ * DPR;       /* canvas physical resolution */

    var canvas = document.createElement('canvas');
    canvas.width  = CSZ;
    canvas.height = CSZ;
    canvas.style.cssText =
      'position:absolute;inset:0;width:' + SZ + 'px;height:' + SZ + 'px;' +
      'border-radius:50%;pointer-events:none;z-index:0;';
    fab.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    /* Icon floats above canvas */
    var iconSpan = document.createElement('span');
    iconSpan.className = 'm-fab-icon';
    iconSpan.style.cssText =
      'position:relative;z-index:2;display:flex;align-items:center;' +
      'justify-content:center;filter:drop-shadow(0 0 4px rgba(255,255,255,.55));';
    iconSpan.innerHTML = SVG_MENU;
    fab._iconSpan = iconSpan;
    fab.appendChild(iconSpan);

    document.body.appendChild(fab);

    /* ── Ribbon system ────────────────────────────────── */
    function rnd(a, b) { return a + Math.random() * (b - a); }

    /* HSL palette: vivid hues, avoid near-grey */
    var HUE_STOPS = [260, 200, 160, 45, 10, 290, 25, 185];
    var RIBBON_COUNT = 7;
    var R = CSZ / 2;          /* circle radius in canvas px */
    var CX = R, CY = R;

    function makeRibbon() {
      var hue = HUE_STOPS[Math.floor(Math.random() * HUE_STOPS.length)];
      var sat = Math.round(rnd(70, 100));
      var lit = Math.round(rnd(55, 80));
      var ltr = Math.random() > 0.5;
      var speed = rnd(28, 110) * DPR;        /* px/s in canvas space */
      var y0 = rnd(0.1, 0.9) * CSZ;         /* vertical lane, full height */
      var thick = rnd(1.5, 5.5) * DPR;
      return {
        hue: hue, sat: sat, lit: lit,
        ltr: ltr,
        speed: ltr ? speed : -speed,
        x: ltr ? -R * 0.6 : CSZ + R * 0.6,  /* start just outside circle */
        y0: y0,                              /* vertical centre of lane */
        swayAmp:  rnd(3, 11) * DPR,
        swayFreq: rnd(0.4, 1.4),
        phase:    rnd(0, Math.PI * 2),
        thick: thick,
        /* trail: ring-buffer of recent {x,y} points */
        trail: [],
        TRAIL_LEN: Math.round(rnd(14, 32)),
      };
    }

    var ribbons = [];
    for (var ri = 0; ri < RIBBON_COUNT; ri++) {
      var rb = makeRibbon();
      /* stagger initial positions so ball is not empty on load */
      rb.x = rnd(-R * 0.5, CSZ + R * 0.5);
      ribbons.push(rb);
    }

    /* Clip path: circle */
    function clipCircle() {
      ctx.beginPath();
      ctx.arc(CX, CY, R - DPR * 0.5, 0, Math.PI * 2);
      ctx.clip();
    }

    /* Glass sphere overlay — painted on top every frame */
    function drawGlass() {
      /* Soft radial vignette darkening edges */
      var vign = ctx.createRadialGradient(CX, CY, R * 0.3, CX, CY, R);
      vign.addColorStop(0, 'rgba(0,0,0,0)');
      vign.addColorStop(1, 'rgba(0,0,0,0.52)');
      ctx.fillStyle = vign;
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.fill();

      /* Specular highlight — top-left */
      var hx = CX - R * 0.28, hy = CY - R * 0.30;
      var spec = ctx.createRadialGradient(hx, hy, 0, hx, hy, R * 0.52);
      spec.addColorStop(0, 'rgba(255,255,255,0.28)');
      spec.addColorStop(0.4, 'rgba(255,255,255,0.08)');
      spec.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = spec;
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.fill();

      /* Thin bright rim */
      ctx.beginPath();
      ctx.arc(CX, CY, R - DPR * 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = DPR;
      ctx.stroke();
    }

    var lastTs = null;
    function ribbonFrame(ts) {
      if (lastTs === null) lastTs = ts;
      var dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      /* Save, clip to circle */
      ctx.save();
      ctx.clearRect(0, 0, CSZ, CSZ);
      clipCircle();

      /* Dark glass base — slight transparency so trails linger */
      ctx.fillStyle = 'rgba(14,14,20,0.82)';
      ctx.fillRect(0, 0, CSZ, CSZ);

      /* Update & draw each ribbon */
      for (var i = 0; i < ribbons.length; i++) {
        var rb = ribbons[i];
        rb.phase += rb.swayFreq * Math.PI * 2 * dt;
        rb.x += rb.speed * dt;
        var y = rb.y0 + Math.sin(rb.phase) * rb.swayAmp;

        /* Store trail point */
        rb.trail.push({ x: rb.x, y: y });
        if (rb.trail.length > rb.TRAIL_LEN) rb.trail.shift();

        /* Draw trail as a series of line segments with fading alpha */
        if (rb.trail.length > 2) {
          for (var s = 1; s < rb.trail.length; s++) {
            var prog = s / rb.trail.length;         /* 0=oldest, 1=newest */
            var alpha = prog * prog;                 /* quadratic: sharp tail */
            /* fade out at circle entry/exit */
            var xc = rb.trail[s].x;
            var distEdge = Math.min(
              Math.abs(xc),
              Math.abs(xc - CSZ)
            ) / (R * 0.4);
            alpha *= Math.min(1, distEdge);

            ctx.beginPath();
            ctx.moveTo(rb.trail[s-1].x, rb.trail[s-1].y);
            ctx.lineTo(rb.trail[s].x,   rb.trail[s].y);
            ctx.strokeStyle =
              'hsla(' + rb.hue + ',' + rb.sat + '%,' + rb.lit + '%,' +
              alpha.toFixed(3) + ')';
            ctx.lineWidth = rb.thick * prog;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
        }

        /* Respawn when fully out of bounds */
        var out = rb.ltr ? (rb.x > CSZ + R * 0.6)
                         : (rb.x < -R * 0.6);
        if (out) {
          var nb = makeRibbon();
          ribbons[i] = nb;
        }
      }

      /* Glass sphere composited on top */
      ctx.restore();
      ctx.save();
      drawGlass();
      ctx.restore();

      requestAnimationFrame(ribbonFrame);
    }
    requestAnimationFrame(ribbonFrame);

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
