/**
 * mobile-ui.js
 * Injects the floating-action-button (FAB) navigation on mobile.
 * Reacts to window resize so DevTools responsive-mode works
 * without a full page reload.
 */
(function () {
  'use strict';

  /* ── SVG icons ────────────────────────────────────────── */
  var SVG_MENU = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="17" x2="21" y2="17"/></svg>';
  var SVG_CLOSE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>';

  /* ── State ────────────────────────────────────────────── */
  var fab     = null;
  var panel   = null;
  var overlay = null;
  var isOpen  = false;
  var isMobile = false;

  /* ── Build DOM once ───────────────────────────────────── */
  function build() {
    var navEl     = document.querySelector('nav');
    var sidebarEl = document.querySelector('.sidebar');
    if (!navEl && !sidebarEl) return false;

    /* Overlay */
    overlay = document.createElement('div');
    overlay.className = 'm-overlay';
    document.body.appendChild(overlay);

    /* Panel */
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

    /* FAB */
    fab = document.createElement('button');
    fab.className = 'm-fab';
    fab.setAttribute('aria-label', '打开导航');
    fab.innerHTML = SVG_MENU;
    document.body.appendChild(fab);

    /* Events */
    fab.addEventListener('click', function (e) {
      e.stopPropagation();
      isOpen ? close() : open();
    });

    overlay.addEventListener('click', close);

    panel.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== panel) {
        if (t.tagName === 'A' && !t.classList.contains('sep') &&
            t.getAttribute('href') && t.getAttribute('href') !== '#') {
          close();
          return;
        }
        t = t.parentElement;
      }
    });

    return true;
  }

  /* ── Show / hide the FAB & panel ─────────────────────── */
  function show() {
    if (!fab) return;
    fab.style.display = 'flex';
    overlay.classList.add('is-visible');
    /* panel stays hidden (opacity:0) until opened */
    panel.classList.add('is-visible');
  }

  function hide() {
    if (!fab) return;
    close();
    fab.style.display = 'none';
    overlay.classList.remove('is-visible', 'is-open');
    panel.classList.remove('is-visible', 'is-open');
  }

  /* ── Open / close the panel ───────────────────────────── */
  function open() {
    isOpen = true;
    fab.setAttribute('aria-label', '关闭导航');
    fab.innerHTML = SVG_CLOSE;
    fab.classList.add('is-open');
    panel.classList.add('is-open');
    overlay.classList.add('is-open');
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    fab.setAttribute('aria-label', '打开导航');
    fab.innerHTML = SVG_MENU;
    fab.classList.remove('is-open');
    panel.classList.remove('is-open');
    overlay.classList.remove('is-open');
  }

  /* ── Respond to viewport changes ─────────────────────── */
  function checkViewport() {
    var mobile = window.innerWidth <= 768;
    if (mobile === isMobile) return;
    isMobile = mobile;

    if (mobile) {
      if (!fab) {
        /* First time entering mobile — build the DOM */
        if (!build()) return;
      }
      show();
    } else {
      hide();
    }
  }

  /* ── Init ─────────────────────────────────────────────── */
  function init() {
    checkViewport();
    /* Debounced resize listener so DevTools responsive mode works */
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
