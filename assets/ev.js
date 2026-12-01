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
  /* Ad measurement (first-party, no Google tag, OPT-IN): if the visitor arrived from a Google ad, the URL carries a click id
     (gclid / gbraid / wbraid). A small banner asks for permission. Until "Allow" is clicked the id lives only in a JS variable
     on this page: nothing is stored and nothing is sent. After "Allow" it is kept in sessionStorage for this tab only and sent
     ONLY with the steps below (offline click-conversion import). Never with files, reports or contact data. The choice itself
     is remembered for the tab (mri_gc_ok = 1 / 0). No banner, no change for visitors without a click id or with Do-Not-Track. */
  var GC_STEPS = { form_view: 1, upload_started: 1, upload_done: 1, pay_view: 1, download_click: 1 };
  var GC_RE = /^[A-Za-z0-9_-]{1,200}$/, GC_KEYS = ['gclid', 'gbraid', 'wbraid'];
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function urlClickId() {
    try {
      var q = new URLSearchParams(location.search);
      for (var i = 0; i < GC_KEYS.length; i++) {
        var v = q.get(GC_KEYS[i]);
        if (v && GC_RE.test(v)) return [GC_KEYS[i], v];
      }
    } catch (e) {}
    return null;
  }
  function storedClickId() {
    var s = ssGet('mri_gc'), j = s ? s.indexOf(':') : -1;
    if (j > 0 && GC_KEYS.indexOf(s.slice(0, j)) >= 0 && GC_RE.test(s.slice(j + 1))) return [s.slice(0, j), s.slice(j + 1)];
    return null;
  }
  var GC = null, PEND = null;
  if (!off) {
    var choice = ssGet('mri_gc_ok'), fromUrl = urlClickId();
    if (choice === '1') {
      if (fromUrl) ssSet('mri_gc', fromUrl[0] + ':' + fromUrl[1]);
      GC = storedClickId();
    } else if (choice !== '0' && fromUrl) {
      PEND = fromUrl; /* page-local only until the visitor allows it */
    }
  }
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
      post(o);
    } catch (e) {}
  }
  function post(o) {
    try {
      var body = JSON.stringify(o);
      var ok = false;
      if (navigator.sendBeacon) { try { ok = navigator.sendBeacon(URL_EV, new Blob([body], { type: 'text/plain' })); } catch (e) {} }
      if (!ok && window.fetch) fetch(URL_EV, { method: 'POST', body: body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(function () {});
    } catch (e) {}
  }
  ev.countBucket = function (n) { return n <= 1 ? '1' : n <= 10 ? '2-10' : n <= 100 ? '11-100' : '100+'; };
  ev.sizeBucket = function (b) { return b < 10485760 ? '<10MB' : b < 104857600 ? '10-100MB' : '100MB+'; };
  window.mriEv = ev;

  /* consent banner for the ad click id (only shown when PEND is set) */
  function adBanner() {
    var en = LANG === 'en';
    var T = en ? {
      label: 'Ad measurement choice',
      text: "We'd like to note that you came from our Google ad, so we can measure whether our ads work. We never link this to your files or report. Allow?",
      yes: 'Allow', no: 'No thanks', more: 'Privacy details', yesL: 'Allow ad measurement for this visit', noL: 'Do not allow ad measurement'
    } : {
      label: 'בחירה לגבי מדידת מודעות',
      text: 'נשמח לרשום שהגעת דרך המודעה שלנו ב־Google, כדי שנוכל לדעת אם המודעות שלנו עובדות. לעולם לא נקשר את זה לקבצים או לדו״ח שלך. לאשר?',
      yes: 'לאשר', no: 'לא, תודה', more: 'פרטים במדיניות הפרטיות', yesL: 'לאשר מדידת מודעות בביקור הזה', noL: 'לא לאשר מדידת מודעות'
    };
    var priv = document.querySelector('link[rel="privacy-policy"]');
    var href = (priv && priv.getAttribute('href')) || 'privacy.html';
    var box = document.createElement('div');
    box.className = 'adconsent'; box.id = 'adconsent';
    box.setAttribute('role', 'region'); box.setAttribute('aria-label', T.label);
    box.setAttribute('dir', en ? 'ltr' : 'rtl'); box.setAttribute('lang', en ? 'en' : 'he');
    var p = document.createElement('p'); p.id = 'adconsent-text'; p.textContent = T.text + ' ';
    var a = document.createElement('a'); a.href = href + '#ad-measurement'; a.textContent = T.more; p.appendChild(a);
    var bt = document.createElement('div'); bt.className = 'adconsent-btns';
    function mk(txt, lab, cls, fn) {
      var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt;
      b.setAttribute('aria-label', lab); b.setAttribute('aria-describedby', 'adconsent-text');
      b.addEventListener('click', fn); bt.appendChild(b); return b;
    }
    function close() { if (box.parentNode) box.parentNode.removeChild(box); document.documentElement.classList.remove('has-adconsent'); }
    mk(T.yes, T.yesL, 'ac-yes', function () {
      if (PEND) {
        ssSet('mri_gc_ok', '1'); ssSet('mri_gc', PEND[0] + ':' + PEND[1]); GC = PEND; PEND = null;
        /* steps that already happened on this page before consent: record them for ad measurement only (ac:1 = no
           second funnel count) */
        var id = sid();
        if (id) for (var st in GC_STEPS) if (sent[st]) { var o = { s: st, id: id, lang: LANG, ac: 1 }; o[GC[0]] = GC[1]; post(o); }
      }
      close();
    });
    mk(T.no, T.noL, 'ac-no', function () { ssSet('mri_gc_ok', '0'); PEND = null; close(); });
    box.appendChild(p); box.appendChild(bt);
    document.body.appendChild(box);
    document.documentElement.classList.add('has-adconsent');
    if (document.querySelector('.mobile-cta')) box.classList.add('above-mcta');
  }
  if (PEND) { try { adBanner(); } catch (e) {} }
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
