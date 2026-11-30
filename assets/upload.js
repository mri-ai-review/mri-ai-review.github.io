(function () {
  'use strict';
  var API = 'https://yonis-mac-mini.tail2ea6d6.ts.net:8443';
  var MAX_TOTAL = 1536 * 1024 * 1024, MAX_FILES = 3000, CHUNK = 8 * 1024 * 1024;
  var OK_EXT = ['', '.dcm', '.dicom', '.ima', '.zip', '.pdf', '.jpg', '.jpeg', '.png'];
  var form = document.getElementById('upForm');
  if (!form) return;
  var fFiles = document.getElementById('fFiles'), fDir = document.getElementById('fDir');
  var drop = document.getElementById('drop'), sum = document.getElementById('fileSum');
  var status = document.getElementById('formStatus'), btn = document.getElementById('upBtn');
  var progBox = document.getElementById('progBox'), progText = document.getElementById('progText');
  var progFill = document.getElementById('progFill'), progBar = document.getElementById('progBar');
  var chosen = [], skipped = 0, uploading = false;
  var ev = window.mriEv || function () {};
  var EN = (document.documentElement.lang || '').slice(0, 2) === 'en';
  var M = EN ? {
    none_ok: 'No supported files found (DICOM, ZIP, PDF, JPG, PNG).', none: 'No files selected.',
    chosen: function (n, sz) { return n + (n === 1 ? ' file selected (' : ' files selected (') + sz + ')'; },
    skipped: function (n) { return ' · ' + n + ' other files (such as viewer software) will be skipped'; },
    over: ' · over 1.5 GB, please remove some files', many: ' · more than 3,000 files: please ZIP the folder instead',
    prog: function (p, a, b) { return 'Uploading… ' + p + '% (' + a + ' of ' + b + ')'; },
    e_files: 'Please choose files to upload.', e_big: 'The files are larger than 1.5 GB.',
    e_many: 'More than 3,000 files. Please ZIP the folder and upload the ZIP.', e_name: 'Please enter your name.',
    e_contact: 'Please enter a valid phone number or email.', e_health: 'Please confirm consent to processing your health data.',
    e_terms: 'Please accept the Terms of Use.', creating: 'Creating a secure upload…',
    rate: 'Too many requests. Please try again in an hour.', busy: 'The service is busy right now. Please try again later.',
    start: 'We could not start the upload. Please check your details and try again.', thanks: 'Thank you.',
    finished: 'Upload complete. Taking you to your status page…',
    fin_err: 'The upload finished but we could not start the review. Please try again.',
    magic: 'One of the files does not match its file type. Please check it and try again.',
    total: 'The upload is over the 1.5 GB limit.', network: 'The connection dropped during the upload. Please check your internet connection and try again.',
    other: 'Something went wrong with the upload. Please try again.'
  } : {
    none_ok: 'לא נמצאו קבצים מתאימים (DICOM, ZIP, PDF, JPG, PNG).', none: 'לא נבחרו קבצים.',
    chosen: function (n, sz) { return 'נבחרו ' + n + ' קבצים (' + sz + ')'; },
    skipped: function (n) { return ' · ' + n + ' קבצים אחרים (כמו תוכנות צפייה) ידולגו'; },
    over: ' · חריגה מ־1.5GB, נא להסיר חלק מהקבצים', many: ' · יותר מ־3,000 קבצים: עדיף לדחוס ל־ZIP',
    prog: function (p, a, b) { return 'מעלים… ' + p + '% (' + a + ' מתוך ' + b + ')'; },
    e_files: 'נא לבחור קבצים להעלאה.', e_big: 'הקבצים גדולים מ־1.5GB.',
    e_many: 'יותר מ־3,000 קבצים. נא לדחוס את התיקייה ל־ZIP ולהעלות אותו.', e_name: 'נא למלא שם.',
    e_contact: 'נא למלא טלפון או אימייל תקינים.', e_health: 'נדרשת הסכמה לעיבוד המידע הרפואי.',
    e_terms: 'נדרש אישור של תנאי השימוש.', creating: 'יוצרים בקשה מאובטחת…',
    rate: 'נשלחו יותר מדי בקשות. נא לנסות שוב בעוד שעה.', busy: 'השירות עמוס כרגע. נא לנסות שוב מאוחר יותר.',
    start: 'לא הצלחנו להתחיל את ההעלאה. נא לבדוק את הפרטים ולנסות שוב.', thanks: 'תודה.',
    finished: 'ההעלאה הסתיימה. מעבירים לעמוד המעקב…',
    fin_err: 'ההעלאה הסתיימה אבל לא הצלחנו להתחיל את הבחינה. נא לנסות שוב.',
    magic: 'אחד הקבצים אינו בפורמט שתואם לסיומת שלו. נא לבדוק ולנסות שוב.',
    total: 'חריגה מנפח ההעלאה המקסימלי (1.5GB).', network: 'החיבור נקטע במהלך ההעלאה. נא לבדוק את החיבור לאינטרנט ולנסות שוב.',
    other: 'אירעה תקלה בהעלאה. נא לנסות שוב.'
  };

  function extOf(name) {
    var base = name.split('/').pop().toLowerCase();
    if (base === 'dicomdir' || base.charAt(0) === '.') return null;
    var i = base.lastIndexOf('.');
    var ext = i > 0 ? base.slice(i) : '';
    if (/^\.\d+$/.test(ext)) ext = '';          // numbered DICOM files (IM.0001)
    return OK_EXT.indexOf(ext) >= 0 ? ext : null;
  }
  function mb(n) { return n >= 1073741824 ? (n / 1073741824).toFixed(2) + 'GB' : Math.max(0.1, n / 1048576).toFixed(1) + 'MB'; }
  function total() { return chosen.reduce(function (a, f) { return a + f.file.size; }, 0); }

  function addFiles(list) {
    for (var i = 0; i < list.length; i++) {
      var f = list[i], path = f.webkitRelativePath || f.relPath || f.name;
      var ext = extOf(path);
      if (ext === null || f.size === 0) { skipped++; continue; }
      if (chosen.some(function (c) { return c.path === path && c.file.size === f.size; })) continue;
      chosen.push({ file: f, ext: ext, path: path });
    }
    render();
    if (chosen.length && ev.countBucket) ev('files_selected', { n: ev.countBucket(chosen.length), z: ev.sizeBucket(total()) });
  }
  function render() {
    var t = total();
    sum.classList.remove('err');
    if (!chosen.length) { sum.textContent = skipped ? M.none_ok : M.none; return; }
    var txt = M.chosen(chosen.length, mb(t));
    if (skipped) txt += M.skipped(skipped);
    if (t > MAX_TOTAL) { txt += M.over; sum.classList.add('err'); }
    if (chosen.length > MAX_FILES) { txt += M.many; sum.classList.add('err'); }
    sum.textContent = txt;
  }
  fFiles.addEventListener('change', function () { addFiles(fFiles.files); fFiles.value = ''; });
  fDir.addEventListener('change', function () { addFiles(fDir.files); fDir.value = ''; });

  // drag & drop, including folders
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) {
    var items = e.dataTransfer.items, entries = [];
    if (items && items.length && items[0].webkitGetAsEntry) {
      for (var i = 0; i < items.length; i++) { var en = items[i].webkitGetAsEntry(); if (en) entries.push(en); }
      walk(entries).then(addFiles);
    } else addFiles(e.dataTransfer.files);
  });
  function walk(entries) {
    var out = [];
    function visit(entry, prefix) {
      return new Promise(function (res) {
        if (out.length > MAX_FILES + 500) return res();
        if (entry.isFile) entry.file(function (f) { f.relPath = prefix + f.name; out.push(f); res(); }, function () { res(); });
        else if (entry.isDirectory) {
          var r = entry.createReader(), all = [];
          (function more() {
            r.readEntries(function (batch) {
              if (!batch.length) { Promise.all(all.map(function (c) { return visit(c, prefix + entry.name + '/'); })).then(res); }
              else { all = all.concat(Array.prototype.slice.call(batch)); more(); }
            }, function () { res(); });
          })();
        } else res();
      });
    }
    return Promise.all(entries.map(function (e) { return visit(e, ''); })).then(function () { return out; });
  }

  function setProg(done, all, label) {
    var pct = all ? Math.min(100, Math.floor(done * 100 / all)) : 0;
    progFill.style.width = pct + '%';
    progBar.setAttribute('aria-valuenow', String(pct));
    progText.textContent = label || M.prog(pct, mb(done), mb(all));
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  async function postChunk(job, token, idx, ext, off, blob, last) {
    var url = API + '/api/file?j=' + encodeURIComponent(job) + '&t=' + encodeURIComponent(token) + '&i=' + idx +
      '&ext=' + encodeURIComponent(ext) + '&off=' + off + '&last=' + (last ? 1 : 0);
    for (var attempt = 0; attempt < 6; attempt++) {
      try {
        var r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: blob });
        var j = await r.json().catch(function () { return {}; });
        if (r.ok) return { size: j.size };
        if (r.status === 409 && j.error === 'offset') return { resync: j.size };
        if (r.status === 415) throw Object.assign(new Error('magic'), { fatal: true });
        if (r.status === 413) throw Object.assign(new Error('total'), { fatal: true });
        if (r.status === 403 || r.status === 400) throw Object.assign(new Error(j.error || 'bad'), { fatal: true });
      } catch (e) { if (e.fatal) throw e; }
      await sleep(1500 * (attempt + 1));
    }
    throw new Error('network');
  }

  async function uploadFile(job, token, idx, item, onBytes) {
    var f = item.file, off = 0;
    if (f.size === 0) return;
    while (off < f.size) {
      var end = Math.min(off + CHUNK, f.size);
      var res = await postChunk(job, token, idx, item.ext, off, f.slice(off, end), end >= f.size);
      if (res.resync !== undefined) { onBytes(res.resync - off); off = res.resync; continue; }
      onBytes(end - off); off = end;
    }
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (uploading) return;
    status.textContent = '';
    var el = form.elements, name = el['name'].value.trim(), contact = el['contact'].value.trim();
    var t = total();
    var err = !chosen.length ? M.e_files :
      t > MAX_TOTAL ? M.e_big :
      chosen.length > MAX_FILES ? M.e_many :
      name.length < 2 ? M.e_name :
      !(/^[+0-9 ()-]{8,24}$/.test(contact) || /^[^@\s<>"']+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(contact)) ? M.e_contact :
      !el['consent_health'].checked ? M.e_health :
      !el['consent_terms'].checked ? M.e_terms : '';
    if (err) {
      ev('upload_error', { code: !chosen.length ? 'v_no_files' : t > MAX_TOTAL ? 'v_too_big' : chosen.length > MAX_FILES ? 'v_too_many' :
        name.length < 2 ? 'v_name' : err === M.e_contact ? 'v_contact' : 'v_consent' });
      status.textContent = err; status.style.color = '#a1260f'; return;
    }
    status.style.color = '';
    var errCode = '';
    uploading = true; btn.disabled = true; progBox.style.display = 'block';
    window.addEventListener('beforeunload', guard);
    try {
      setProg(0, t, M.creating);
      var r = await fetch(API + '/api/job', { method: 'POST', body: new URLSearchParams(new FormData(form)) });
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok || !j.ok) {
        errCode = r.status === 429 ? 'job_rate' : r.status === 503 ? 'job_busy' : 'job_' + r.status;
        throw Object.assign(new Error(r.status === 429 ? M.rate : r.status === 503 ? M.busy : M.start), { user: true });
      }
      if (j.honeypot) { status.textContent = M.thanks; return; }
      var job = j.job, token = j.token, done = 0, next = 0;
      ev('upload_started');
      var onBytes = function (n) { done += n; setProg(done, t); if (done * 2 >= t) ev('upload_progress_50'); };
      async function workerLoop() {
        while (next < chosen.length) { var i = next++; await uploadFile(job, token, i, chosen[i], onBytes); }
      }
      var lanes = chosen.length > 20 ? 4 : 2;
      var ps = []; for (var k = 0; k < lanes; k++) ps.push(workerLoop());
      await Promise.all(ps);
      setProg(t, t, M.finished);
      var fr = await fetch(API + '/api/finalize?j=' + encodeURIComponent(job) + '&t=' + encodeURIComponent(token), { method: 'POST' });
      if (!fr.ok) { errCode = 'finalize_' + fr.status; throw Object.assign(new Error(M.fin_err), { user: true }); }
      ev('upload_done');
      window.removeEventListener('beforeunload', guard);
      location.href = 'status.html#j=' + encodeURIComponent(job) + '&t=' + encodeURIComponent(token);
    } catch (ex) {
      var m = ex && ex.message;
      ev('upload_error', { code: errCode || (m === 'magic' || m === 'total' || m === 'network' ? m :
        (m && /^[a-z_]{1,20}$/.test(m)) ? 'chunk_' + m : 'other') });
      status.style.color = '#a1260f';
      status.textContent = m === 'magic' ? M.magic : m === 'total' ? M.total : m === 'network' ? M.network :
        (ex && ex.user) ? m : M.other;
      progBox.style.display = 'none';
    } finally {
      uploading = false; btn.disabled = false;
      window.removeEventListener('beforeunload', guard);
    }
  });
  function guard(e) { e.preventDefault(); e.returnValue = ''; }
})();
