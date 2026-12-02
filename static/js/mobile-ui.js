/**
 * mobile-ui.js
 * Injects the floating-action-button (FAB) navigation for mobile screens.
 * On desktop (> 768 px) this script does nothing.
 */
(function () {
  'use strict';

  /* SVG icons --------------------------------------------------------- */
  var ICON_MENU = [
    '<svg width="22" height="22" viewBox="0 0 24 24"',
    ' fill="none" stroke="currentColor" stroke-width="2.5"',
    ' stroke-linecap="round" stroke-linejoin="round">',
    '<line x1="3" y1="7"  x2="21" y2="7"/>',
    '<line x1="3" y1="12" x2="21" y2="12"/>',
    '<line x1="3" y1="17" x2="21" y2="17"/>',
    '</svg>'
  ].join('');

  var ICON_CLOSE = [
    '<svg width="22" height="22" viewBox="0 0 24 24"',
    ' fill="none" stroke="currentColor" stroke-width="2.5"',
    ' stroke-linecap="round" stroke-linejoin="round">',
    '<line x1="5" y1="5"  x2="19" y2="19"/>',
    '<line x1="19" y1="5" x2="5"  y2="19"/>',
    '</svg>'
  ].join('');

  /* ------------------------------------------------------------------- */
  function init() {
    /* Only run on mobile viewports */
    if (!window.matchMedia('(max-width: 768px)').matches) return;

    var navEl     = document.querySelector('nav');
    var sidebarEl = document.querySelector('.sidebar');

    /* Nothing to show? Skip. */
    if (!navEl && !sidebarEl) return;

    /* ── Overlay ─────────────────────────────────────────────────── */
    var overlay = document.createElement('div');
    overlay.className = 'm-overlay';
    overlay.style.display = 'block';          /* activate CSS rules   */
    document.body.appendChild(overlay);

    /* ── Panel ───────────────────────────────────────────────────── */
    var panel = document.createElement('div');
    panel.className = 'm-panel';
    panel.style.display = 'flex';             /* activate CSS rules   */

    /* Breadcrumb nav row */
    if (navEl) {
      var panelNav = document.createElement('div');
      panelNav.className = 'm-panel-nav';
      panelNav.innerHTML = navEl.innerHTML;
      panel.appendChild(panelNav);
    }

    /* Section list */
    if (sidebarEl) {
      var secTitle = document.createElement('div');
      secTitle.className = 'm-panel-sec-title';
      secTitle.textContent = '本章小节';
      panel.appendChild(secTitle);

      var secContainer = document.createElement('div');
      secContainer.className = 'm-panel-secs';

      var ul = sidebarEl.querySelector('ul');
      if (ul) {
        secContainer.appendChild(ul.cloneNode(true));
      }
      panel.appendChild(secContainer);
    }

    document.body.appendChild(panel);

    /* ── FAB button ──────────────────────────────────────────────── */
    var fab = document.createElement('button');
    fab.className = 'm-fab';
    fab.setAttribute('aria-label', '打开导航');
    fab.style.display = 'flex';               /* activate CSS rules   */
    fab.innerHTML = ICON_MENU;
    document.body.appendChild(fab);

    /* ── State ───────────────────────────────────────────────────── */
    var isOpen = false;

    function openPanel() {
      isOpen = true;
      fab.classList.add('is-open');
      fab.setAttribute('aria-label', '关闭导航');
      fab.innerHTML = ICON_CLOSE;
      panel.classList.add('is-open');
      overlay.classList.add('is-open');
    }

    function closePanel() {
      isOpen = false;
      fab.classList.remove('is-open');
      fab.setAttribute('aria-label', '打开导航');
      fab.innerHTML = ICON_MENU;
      panel.classList.remove('is-open');
      overlay.classList.remove('is-open');
    }

    /* ── Event listeners ─────────────────────────────────────────── */
    fab.addEventListener('click', function (e) {
      e.stopPropagation();
      isOpen ? closePanel() : openPanel();
    });

    overlay.addEventListener('click', closePanel);

    /* Close when a nav link inside the panel is tapped */
    panel.addEventListener('click', function (e) {
      var target = e.target;
      /* Walk up to find an <a> that is NOT the sep dot */
      while (target && target !== panel) {
        if (
          target.tagName === 'A' &&
          !target.classList.contains('sep') &&
          target.getAttribute('href') &&
          target.getAttribute('href') !== '#'
        ) {
          closePanel();
          return;
        }
        target = target.parentElement;
      }
    });
  }

  /* Run after DOM is ready */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
