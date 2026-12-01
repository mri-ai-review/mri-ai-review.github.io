/* Anonymous funnel counter: per-tab random id in sessionStorage (no cookies, nothing persistent),
   step names (+ site language he/en) only, no personal data. Respects Do-Not-Track. Fire-and-forget, never blocks the UI. */
(function () {
  'use strict';
  var URL_EV = 'https://yonis-mac-mini.tail2ea6d6.ts.net:8443/api/ev';
  var off = navigator.doNotTrack === '1' || window.doNotTrack === '1';
  var sent = {}, ONCE = { page_view: 1, scroll_50: 1, form_view: 1, form_start: 1, consent_checked: 1, upload_started: 1,
    upload_progress_50: 1, upload_done: 1, status_view: 1, report_ready_view: 1, pay_view: 1, reveal_view: 1, legal_view: 1,
    doc_offer_view: 1, doc_skip: 1, doc_upload_started: 1, doc_upload_done: 1, doc_accepted: 1, doc_rejected: 1 };
  var LANG = (document.documentElement.lang || 'he').slice(0, 2) === 'en' ? 'en' : 'he';
  /* Ad measurement (first-party, no Google tag): if the visitor arrived from a Google ad, the URL carries a click id
     (gclid / gbraid / wbraid). It is kept in sessionStorage for this tab only and sent ONLY with the steps below, so we
     can tell Google "a click led to step X" (offline click-conversion import). Never with files, reports or contact data. */
  var GC_STEPS = { form_view: 1, upload_started: 1, upload_done: 1, pay_view: 1, download_click: 1 };
  var GC_RE = /^[A-Za-z0-9_-]{1,200}$/;
  function clickId() {
    try {
      var q = new URLSearchParams(location.search), keys = ['gclid', 'gbraid', 'wbraid'];
      for (var i = 0; i < keys.length; i++) {
        var v = q.get(keys[i]);
        if (v && GC_RE.test(v)) { sessionStorage.setItem('mri_gc', keys[i] + ':' + v); break; }
      }
      var s = sessionStorage.getItem('mri_gc'), j = s ? s.indexOf(':') : -1;
      if (j > 0 && keys.indexOf(s.slice(0, j)) >= 0 && GC_RE.test(s.slice(j + 1))) return [s.slice(0, j), s.slice(j + 1)];
    } catch (e) {}
    return null;
  }
  var GC = off ? null : clickId();
  function sid() {
    try {
      var s = sessionStorage.getItem('mri_ev');
      if (!s) {
        var a = new Uint8Array(8); crypto.getRandomValues(a);
        s = Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        sessionStorage.setItem('mri_ev', s);
      }
      return s;
    } catch (e) { return null; }
  }
  function ev(step, extra) {
    if (off || (ONCE[step] && sent[step])) return;
    sent[step] = 1;
    try {
      var id = sid(); if (!id) return;
      var o = { s: step, id: id, lang: LANG };
      if (GC && GC_STEPS[step]) o[GC[0]] = GC[1];
      if (extra) for (var k in extra) o[k] = extra[k];
      var body = JSON.stringify(o);
      var ok = false;
      if (navigator.sendBeacon) { try { ok = navigator.sendBeacon(URL_EV, new Blob([body], { type: 'text/plain' })); } catch (e) {} }
      if (!ok && window.fetch) fetch(URL_EV, { method: 'POST', body: body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(function () {});
    } catch (e) {}
  }
  ev.countBucket = function (n) { return n <= 1 ? '1' : n <= 10 ? '2-10' : n <= 100 ? '11-100' : '100+'; };
  ev.sizeBucket = function (b) { return b < 10485760 ? '<10MB' : b < 104857600 ? '10-100MB' : '100MB+'; };
  window.mriEv = ev;
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a.lang-switch');
    if (a) ev('lang_switch');
  }, true);

  var page = (document.currentScript && document.currentScript.getAttribute('data-page')) || '';
  if (page === 'legal') { ev('legal_view'); return; }
  if (page === 'status') { ev('status_view'); return; }
  if (page !== 'landing') return;

  ev('page_view');
  function onScroll() {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    if (max > 0 && (h.scrollTop || document.body.scrollTop) / max >= 0.5) { ev('scroll_50'); window.removeEventListener('scroll', onScroll); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a.cta, a[href="#upload"]');
    if (a) ev('cta_click');
  }, true);
  var up = document.getElementById('upload'), form = document.getElementById('upForm');
  if (up && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { ev('form_view'); io.disconnect(); } });
    }, { threshold: 0.25 });
    io.observe(up);
  }
  if (form) {
    form.addEventListener('focusin', function () { ev('form_start'); });
    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.type === 'file') ev('form_start');
      if (t && t.type === 'checkbox' && /^consent_/.test(t.name) && t.checked) ev('consent_checked');
    });
    form.addEventListener('submit', function () { ev('submit_click'); }, true);
  }
})();
