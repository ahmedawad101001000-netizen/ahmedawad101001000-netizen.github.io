(function () {
  'use strict';
  var doc = document, root = doc.documentElement;

  /* ── Reveal on scroll (مرة واحدة لكل عنصر) ── */
  var targets = doc.querySelectorAll('.rv,.rvx,.stp,.ci,.env');
  function show(el) { el.classList.add('in'); }

  if (!('IntersectionObserver' in window)) {
    targets.forEach(show);                       // متصفح قديم: اظهر كله
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el) { io.observe(el); });
    // شبكة أمان: لو لأي سبب حاجة متظهرتش، اظهرها بعد 6 ثواني
    setTimeout(function () { targets.forEach(show); }, 6000);
  }

  /* ── إيقاف الانيميشن والـ canvas لما التاب يتخبي ── */
  function onVis() {
    root.classList.toggle('tab-hidden', doc.hidden);
    // في لوب الـ #glowbg: if (document.hidden) return;  أو اسمع الحدث ده
    doc.dispatchEvent(new CustomEvent('tabvisibility', { detail: { hidden: doc.hidden } }));
  }
  doc.addEventListener('visibilitychange', onVis);

  /* ── Toast: قارئ الشاشة يسمعه ── */
  doc.querySelectorAll('.toast').forEach(function (t) {
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
  });

  /* ── Modal (.cs): قفل السكرول، Esc، focus trap، رجوع الـ focus ── */
  var modal = doc.querySelector('.cs');
  if (!modal) return;

  var panel = modal.querySelector('.cspanel') || modal;
  var closeBtn = modal.querySelector('.csx');
  var lastFocus = null;
  var FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,video[controls],[tabindex]:not([tabindex="-1"])';

  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  if (closeBtn && !closeBtn.getAttribute('aria-label')) closeBtn.setAttribute('aria-label', 'إغلاق');
  var prev = modal.querySelector('.csprev'), next = modal.querySelector('.csnext');
  if (prev && !prev.getAttribute('aria-label')) prev.setAttribute('aria-label', 'السابق');
  if (next && !next.getAttribute('aria-label')) next.setAttribute('aria-label', 'التالي');

  function isOpen() { return modal.classList.contains('on'); }

  function onOpen() {
    lastFocus = doc.activeElement;
    var sbw = window.innerWidth - root.clientWidth;          // يمنع قفزة الصفحة لما السكرول يختفي
    if (sbw > 0) doc.body.style.paddingInlineEnd = sbw + 'px';
    doc.body.classList.add('lock');
    requestAnimationFrame(function () { (closeBtn || panel).focus({ preventScroll: true }); });
  }
  function onClose() {
    doc.body.classList.remove('lock');
    doc.body.style.paddingInlineEnd = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    lastFocus = null;
  }

  var wasOpen = isOpen();
  new MutationObserver(function () {
    var now = isOpen();
    if (now === wasOpen) return;
    wasOpen = now;
    now ? onOpen() : onClose();
  }).observe(modal, { attributes: true, attributeFilter: ['class'] });

  doc.addEventListener('keydown', function (e) {
    if (!isOpen()) return;
    if (e.key === 'Escape' && closeBtn) { closeBtn.click(); return; }
    if (e.key !== 'Tab') return;
    var items = Array.prototype.filter.call(panel.querySelectorAll(FOCUSABLE), function (el) { return el.offsetParent !== null; });
    if (!items.length) { e.preventDefault(); return; }
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  });
})();
