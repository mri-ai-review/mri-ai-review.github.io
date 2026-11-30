/* Status page: progress -> optional doctor's-report step -> display-only pay screen -> free intro reveal -> PDF.
   Nothing is ever charged and no payment details are collected. Shared by / (Hebrew) and /en/ (English). */
(function () {
  'use strict';
  var ev = window.mriEv || function () {};
  var API = 'https://yonis-mac-mini.tail2ea6d6.ts.net:8443';
  var EN = (document.documentElement.lang || '').slice(0, 2) === 'en';
  var DOC_MAX = 25 * 1024 * 1024, CHUNK = 8 * 1024 * 1024, DOC_EXT = ['.pdf', '.jpg', '.jpeg', '.png'];
  var T = EN ? {
    steps: ['Files received', 'Unpacking and checking the files', 'Preparing images and removing identifying details', 'First pass on every image (GPT)', 'In-depth review and cross-check (Claude)', 'Building the report'],
    done: ' (done)', active: ' (in progress)',
    bad: 'This link is invalid or has expired (reports are deleted 30 days after upload).',
    nolink: 'The status link is missing. Please use the link you got after uploading.',
    notdone: 'The upload was not completed. If you closed the page midway, please upload again from the home page.',
    queued: function (n) { return 'Your review is in the queue' + (n ? ' (' + n + ' ahead of you)' : '') + ' and will start shortly.'; },
    running: 'Your review is running…', offline: 'Can\'t reach the server right now. Retrying in a moment…', failed: 'Something went wrong during processing.',
    money: function (n) { return '$' + n; },
    row_main: 'AI review of your MRI (Claude + GPT)', row_pdf: 'PDF report: summary + detailed report', incl: 'Included',
    row_add: 'Addendum: comparison with your doctor\'s report', row_disc: 'Discount for your doctor\'s written report',
    total: 'Total', pay: function (p) { return 'Continue to payment · ' + p; },
    d_pick: 'Please choose a PDF, JPG or PNG file.', d_big: 'The file is larger than 25 MB.', d_empty: 'The file is empty.',
    d_up: function (p) { return 'Uploading… ' + p + '%'; }, d_magic: 'This file doesn\'t match its file type. Please check it and try again.',
    d_net: 'The connection dropped. Please try again.', d_closed: 'This step is no longer available for this job.',
    d_err: 'The upload didn\'t work. Please try again or skip this step.',
    rej: 'Thanks for uploading. This file doesn\'t look like a written report from a doctor or radiologist, so no discount applies. Your report is ready at the regular price.',
    err: 'We couldn\'t check the file this time, so no discount applies. Your report is ready at the regular price.',
    acc: 'Your doctor\'s report was accepted. A comparison addendum has been added to your PDF and the discount is applied.',
    slow: 'This is taking longer than usual. You can wait, or continue at the regular price.',
    rej_id: 'It looks like the report you uploaded is not from this exam (the name, date or body area do not match). Please upload the report for this exam.',
    rej_mri: 'The document you uploaded does not look like the report of an MRI exam (for example a CT, X-ray or ultrasound report). Please upload the written report of the MRI exam.',
    rej_mri_final: 'The document you uploaded does not look like the report of an MRI exam (for example a CT, X-ray or ultrasound report), so no discount applies. Your report is ready at the regular price.',
    rej_id_final: 'The report you uploaded does not appear to belong to this exam (the name, date or body area do not match), so no discount applies. Your report is ready at the regular price.',
    unver: 'Note: we could not verify that the report belongs to this same exam (no name or date we could compare). The addendum says so at the top.',
    a_agree: 'Agreements', a_diff: 'Differences', a_open: 'Open questions for your doctor', a_none: 'None noted.'
  } : {
    steps: ['הקבצים התקבלו', 'חילוץ ובדיקת הקבצים', 'הכנת תמונות והסרת פרטים מזהים', 'ניתוח ראשוני של כל תמונה (GPT)', 'ניתוח מעמיק והצלבה (Claude)', 'הפקת הדוח'],
    done: ' (הושלם)', active: ' (בביצוע)',
    bad: 'הקישור אינו תקף או שפג תוקפו (הדו״חות נמחקים 30 יום אחרי ההעלאה).',
    nolink: 'חסר קישור מעקב. השתמשו בקישור שקיבלתם אחרי ההעלאה.',
    notdone: 'ההעלאה לא הושלמה. אם סגרתם את העמוד באמצע, נא להעלות שוב מעמוד הבית.',
    queued: function (n) { return 'הבחינה בתור' + (n ? ' (לפניכם ' + n + ')' : '') + ' ותתחיל בקרוב.'; },
    running: 'האנליזה מתבצעת…', offline: 'אין חיבור לשרת כרגע. ננסה שוב בעוד רגע…', failed: 'אירעה תקלה בעיבוד.',
    money: function (n) { return n + ' ₪'; },
    row_main: 'בחינת MRI באמצעות AI (Claude + GPT)', row_pdf: 'דו״ח PDF: סיכום + דוח מפורט', incl: 'כלול',
    row_add: 'תוספת: השוואה לדו״ח הכתוב של הרופא', row_disc: 'הנחה על צירוף הדו״ח הכתוב של הרופא',
    total: 'סה״כ לתשלום', pay: function (p) { return 'מעבר לתשלום · ' + p; },
    d_pick: 'נא לבחור קובץ PDF, ‏JPG או PNG.', d_big: 'הקובץ גדול מ־25MB.', d_empty: 'הקובץ ריק.',
    d_up: function (p) { return 'מעלים… ' + p + '%'; }, d_magic: 'הקובץ אינו בפורמט שתואם לסיומת שלו. נא לבדוק ולנסות שוב.',
    d_net: 'החיבור נקטע. נא לנסות שוב.', d_closed: 'השלב הזה כבר אינו זמין לעבודה זו.',
    d_err: 'ההעלאה לא הצליחה. נא לנסות שוב או לדלג על השלב.',
    rej: 'תודה על ההעלאה. הקובץ לא נראה כמו דו״ח כתוב של רופא או רדיולוג, ולכן ההנחה לא חלה. הדו״ח שלכם מוכן במחיר הרגיל.',
    err: 'לא הצלחנו לבדוק את הקובץ הפעם, ולכן ההנחה לא חלה. הדו״ח שלכם מוכן במחיר הרגיל.',
    acc: 'הדו״ח של הרופא התקבל. נוספה לקובץ ה־PDF תוספת השוואה, וההנחה הופעלה.',
    slow: 'זה לוקח יותר זמן מהרגיל. אפשר להמתין, או להמשיך במחיר הרגיל.',
    rej_id: 'נראה שהדו״ח שהעליתם אינו שייך לאותה בדיקה (שם/תאריך/אזור גוף לא תואמים). אנא העלו את הדו״ח של הבדיקה הזו.',
    rej_mri: 'המסמך שהעליתם אינו נראה כדו״ח של בדיקת MRI (למשל CT, רנטגן או אולטרסאונד). אנא העלו את הדו״ח הכתוב של בדיקת ה־MRI.',
    rej_mri_final: 'המסמך שהעליתם אינו נראה כדו״ח של בדיקת MRI (למשל CT, רנטגן או אולטרסאונד), ולכן ההנחה לא חלה. הדו״ח שלכם מוכן במחיר הרגיל.',
    rej_id_final: 'נראה שהדו״ח שהעליתם אינו שייך לאותה בדיקה (שם/תאריך/אזור גוף לא תואמים), ולכן ההנחה לא חלה. הדו״ח שלכם מוכן במחיר הרגיל.',
    unver: 'שימו לב: לא ניתן היה לוודא שהדו״ח שייך לאותה בדיקה (לא נמצא שם או תאריך להשוואה). הדבר מצוין גם בראש התוספת.',
    a_agree: 'נקודות הסכמה', a_diff: 'הבדלים', a_open: 'שאלות פתוחות לרופא', a_none: 'לא צוינו.'
  };
  var h = new URLSearchParams(location.hash.slice(1));
  var job = h.get('j') || '', tok = h.get('t') || '';
  var $ = function (id) { return document.getElementById(id); };
  var q = '?j=' + encodeURIComponent(job) + '&t=' + encodeURIComponent(tok);
  var last = null, docWaitStart = 0, timer = null, lastMsg = '';
  ['jobId', 'jobId3'].forEach(function (i) { var e = $(i); if (e) e.textContent = job || '—'; });
  var PANELS = ['pProgress', 'pDoc', 'pDocWait', 'pReady', 'pPay', 'pFree', 'pFail'];
  function show(id) { PANELS.forEach(function (p) { $(p).classList.toggle('hidden', p !== id); }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function drawSteps(steps, state) {
    var ol = $('steps'); ol.innerHTML = '';
    T.steps.forEach(function (label0, i) {
      var s = steps[i] || {}, li = document.createElement('li');
      var done = s.done || (i === 0 && state !== 'uploading');
      li.className = done ? 'done' : (s.active ? 'active' : '');
      var dot = el('span', 'dot', done ? '✓' : String(i + 1)); dot.setAttribute('aria-hidden', 'true');
      li.appendChild(dot); li.appendChild(el('span', '', label0 + (done ? T.done : s.active ? T.active : '')));
      ol.appendChild(li);
    });
  }
  function row(box, a, b, cls) { var r = el('div', 'row' + (cls ? ' ' + cls : '')); r.appendChild(el('span', '', a)); var s = el('span'); if (b instanceof Node) s.appendChild(b); else s.textContent = b; r.appendChild(s); box.appendChild(r); }
  function priceNode(s) {
    if (!s.discount) return document.createTextNode(T.money(s.price));
    var f = document.createDocumentFragment(), del = el('del', 'was', T.money(s.price_full));
    f.appendChild(del); f.appendChild(document.createTextNode(' ')); f.appendChild(el('b', '', T.money(s.price)));
    return f;
  }
  function fillPay(box, s, withPdf) {
    box.innerHTML = '';
    if (!withPdf) row(box, EN ? 'Job ID' : 'מספר עבודה', job);
    row(box, T.row_main, T.money(s.price_full));
    if (withPdf) row(box, T.row_pdf, T.incl);
    if (s.discount) { row(box, T.row_add, T.incl); row(box, T.row_disc, '−' + T.money(s.price_full - s.price)); }
    row(box, T.total, priceNode(s), 'total');
  }
  function showReady(s) {
    var note = $('docNote');
    note.className = 'docnote hidden';
    if (s.doc === 'done') { note.textContent = T.acc + (s.doc_identity === 'unverified' ? ' ' + T.unver : ''); note.className = 'docnote ok'; ev('doc_accepted'); }
    else if (s.doc === 'rejected') { note.textContent = s.doc_reason === 'identity_mismatch' ? T.rej_id_final : s.doc_reason === 'not_mri_report' ? T.rej_mri_final : T.rej; note.className = 'docnote'; ev('doc_rejected'); }
    else if (s.doc === 'error') { note.textContent = T.err; note.className = 'docnote'; }
    fillPay($('payRows'), s, true);
    $('payBtn').textContent = '';
    $('payBtn').appendChild(document.createTextNode(T.pay(T.money(s.price))));
    show('pReady'); ev('report_ready_view');
  }
  function addList(parent, title, items) {
    parent.appendChild(el('h3', '', title));
    var ul = el('ul');
    (items && items.length ? items : [T.a_none]).forEach(function (x) { ul.appendChild(el('li', '', x)); });
    parent.appendChild(ul);
  }
  function reveal(s) {
    $('dlBtn').href = API + '/api/report' + q;
    var box = $('addBox');
    box.innerHTML = '';
    if (s && s.addendum && (s.addendum.agreements || s.addendum.differences)) {
      box.appendChild(el('h2', '', EN ? 'How the AI review compares with your doctor\'s written report' : 'השוואה בין בחינת ה־AI לבין הדו״ח הכתוב של הרופא'));
      if (s.addendum.doctor_report_summary) box.appendChild(el('p', '', s.addendum.doctor_report_summary));
      addList(box, T.a_agree, s.addendum.agreements);
      addList(box, T.a_diff, s.addendum.differences);
      addList(box, T.a_open, s.addendum.open_questions);
      box.appendChild(el('p', 'small', EN ? 'Also included at the end of your PDF. Produced by AI only; it is not medical advice. A difference does not mean either side is right: ask your doctor.' :
        'מופיע גם בסוף קובץ ה־PDF. הופק על ידי AI בלבד ואינו ייעוץ רפואי. הבדל אינו אומר שאחד הצדדים צודק: כדאי לשאול את הרופא.'));
      box.classList.remove('hidden');
    } else box.classList.add('hidden');
    show('pFree'); $('pFree').focus(); ev('reveal_view');
  }

  async function poll() {
    clearTimeout(timer);
    try {
      var r = await fetch(API + '/api/status' + q, { cache: 'no-store' });
      if (r.status === 403) { show('pProgress'); $('msg').textContent = T.bad; $('spin').style.display = 'none'; return; }
      var s = await r.json(); last = s;
      if (s.state === 'done' && s.ready) {
        if (s.revealed) return reveal(s);
        if (s.doc === 'none' || s.doc === 'uploading') {
          if ($('pDoc').classList.contains('hidden') && !docBusy) { show('pDoc'); ev('doc_offer_view'); }
          return;
        }
        if (s.doc === 'rejected' && (s.doc_reason === 'identity_mismatch' || s.doc_reason === 'not_mri_report') && s.doc_retry) {
          // wrong report for this exam, or not a report of an MRI exam: offer one more upload (or skip); no identifiers shown
          if ($('pDoc').classList.contains('hidden') && !docBusy) { show('pDoc'); docMsg(s.doc_reason === 'not_mri_report' ? T.rej_mri : T.rej_id, true); $('docFile').value = ''; ev('doc_rejected'); }
          return;
        }
        if (s.doc === 'queued' || s.doc === 'processing') {
          if (!docWaitStart) docWaitStart = Date.now();
          show('pDocWait');
          if (Date.now() - docWaitStart > 8 * 60 * 1000) $('slowBox').classList.remove('hidden');
          timer = setTimeout(poll, 4000); return;
        }
        return showReady(s);
      }
      if (s.state === 'failed') { $('failMsg').textContent = s.message || T.failed; show('pFail'); return; }
      drawSteps(s.steps || [], s.state);
      var m = s.state === 'uploading' ? T.notdone : s.state === 'queued' ? T.queued(s.queue_pos) : (s.message ? s.message + '…' : T.running);
      if (m !== lastMsg) { $('msg').textContent = m; lastMsg = m; }
    } catch (e) {
      $('msg').textContent = T.offline;
    }
    timer = setTimeout(poll, 5000);
  }

  // ---- optional doctor's-report upload
  var docBusy = false;
  function docMsg(t, bad) { var m = $('docMsg'); m.textContent = t; m.style.color = bad ? '#a1260f' : ''; }
  function extOf(n) { var i = n.lastIndexOf('.'); return i > 0 ? n.slice(i).toLowerCase() : ''; }
  async function postDoc(ext, off, blob, lastChunk) {
    var url = API + '/api/doc' + q + '&ext=' + encodeURIComponent(ext) + '&off=' + off + '&last=' + (lastChunk ? 1 : 0);
    for (var a = 0; a < 5; a++) {
      try {
        var r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: blob });
        var j = await r.json().catch(function () { return {}; });
        if (r.ok) return { size: j.size };
        if (r.status === 409 && j.error === 'offset') return { resync: j.size };
        if (r.status === 415) throw Object.assign(new Error('magic'), { fatal: true });
        if (r.status === 413) throw Object.assign(new Error('big'), { fatal: true });
        if (r.status === 409) throw Object.assign(new Error('closed'), { fatal: true });
        if (r.status === 403 || r.status === 400) throw Object.assign(new Error('bad'), { fatal: true });
      } catch (e) { if (e.fatal) throw e; }
      await new Promise(function (res) { setTimeout(res, 1500 * (a + 1)); });
    }
    throw new Error('network');
  }
  $('docForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    if (docBusy) return;
    var f = $('docFile').files[0];
    var ext = f ? extOf(f.name) : '';
    if (!f || DOC_EXT.indexOf(ext) < 0) { docMsg(T.d_pick, true); ev('upload_error', { code: 'doc_v_type' }); return; }
    if (f.size === 0) { docMsg(T.d_empty, true); return; }
    if (f.size > DOC_MAX) { docMsg(T.d_big, true); ev('upload_error', { code: 'doc_v_big' }); return; }
    docBusy = true; $('docBtn').disabled = true; $('skipBtn').disabled = true;
    ev('doc_upload_started');
    try {
      var off = 0;
      while (off < f.size) {
        var end = Math.min(off + CHUNK, f.size);
        var res = await postDoc(ext, off, f.slice(off, end), end >= f.size);
        off = res.resync !== undefined ? res.resync : end;
        docMsg(T.d_up(Math.floor(off * 100 / f.size)));
      }
      var learn = $('learnOpt') && $('learnOpt').checked;
      if (learn) ev('learn_optin');
      var fr = await fetch(API + '/api/doc_finalize' + q + (learn ? '&learn=1' : ''), { method: 'POST' });
      if (!fr.ok) throw new Error('finalize');
      ev('doc_upload_done');
      docWaitStart = Date.now();
      show('pDocWait');
      poll();
    } catch (ex) {
      var m = ex && ex.message;
      ev('upload_error', { code: 'doc_' + (/^[a-z]{1,12}$/.test(m || '') ? m : 'other') });
      docMsg(m === 'magic' ? T.d_magic : m === 'big' ? T.d_big : m === 'network' ? T.d_net : m === 'closed' ? T.d_closed : T.d_err, true);
    } finally {
      docBusy = false; $('docBtn').disabled = false; $('skipBtn').disabled = false;
    }
  });
  async function skip(evName) {
    if (docBusy) return;
    if (evName) ev(evName);
    try { await fetch(API + '/api/doc_skip' + q, { method: 'POST' }); } catch (e) {}
    poll();
  }
  $('skipBtn').addEventListener('click', function () { skip('doc_skip'); });
  $('slowBtn').addEventListener('click', function () { clearTimeout(timer); showReady(Object.assign({}, last || {}, { doc: 'error', discount: false, price: (last || {}).price_full })); });

  $('payBtn').addEventListener('click', async function () {
    fillPay($('payRows2'), last, false);
    show('pPay'); ev('pay_view');
    await new Promise(function (r) { setTimeout(r, 1800); });
    var s = last;
    try { await fetch(API + '/api/reveal' + q, { method: 'POST' }); var r = await fetch(API + '/api/status' + q, { cache: 'no-store' }); if (r.ok) s = await r.json(); } catch (e) {}
    reveal(s);
  });
  $('dlBtn').addEventListener('click', function () { ev('download_click'); });
  if (!job || !tok) { $('msg').textContent = T.nolink; $('spin').style.display = 'none'; }
  else { drawSteps([], 'queued'); poll(); }
})();
