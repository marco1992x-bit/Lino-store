/* Lino Story — real Firebase admin for the GitHub Pages site.
   Auth: Google / email+password, owner account only (enforced again in
   Firestore rules). Content + settings live in Firestore and sync live to
   every visitor via onSnapshot. Files are stored chunked in Firestore
   because Cloud Storage requires the Blaze plan since Feb 2026; this site
   stays on the free Spark plan, so uploads are size-limited and images are
   compressed. No tracking, no child data, no secret keys (the Firebase web
   config below is public by design; security comes from the rules). */
(function () {
  'use strict';
  if (window.__linoAdminInit) return; window.__linoAdminInit = true;

  var CONFIG = {
    apiKey: 'AIzaSyA-OF1Sye_jEEYi_nn_ROFf2DFiglyPiiI',
    authDomain: 'lino-story.firebaseapp.com',
    projectId: 'lino-story',
    storageBucket: 'lino-story.firebasestorage.app',
    messagingSenderId: '1063754751711',
    appId: '1:1063754751711:web:20bd3dc3bfee1635b7d36a'
  };
  var ADMIN_EMAIL = 'marco1992x@gmail.com';
  var MAX_FILE = 10 * 1024 * 1024;      /* 10 MB hard cap per file on Spark */
  var CHUNK = 550 * 1024;               /* raw bytes per Firestore chunk doc */
  var TYPES = {
    picture: 'قصة مصوّرة', pdf: 'كتاب PDF', epub: 'كتاب EPUB', zip: 'ملف ZIP',
    novel: 'رواية / نص', audio: 'قصة صوتية', video: 'فيديو'
  };

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>\"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(m) { if (typeof window.toast === 'function') window.toast(m); }
  function fmtSize(n) { if (!n) return ''; return n > 1048576 ? (n / 1048576).toFixed(1) + ' ميجا' : Math.max(1, Math.round(n / 1024)) + ' كيلو'; }

  var db = null, auth = null, user = null, isAdmin = false;
  var cloudItems = [], settings = { announce: '', hiddenIds: [] };
  var setupError = '';

  /* ---------- visitor section: cloud content, live ---------- */
  function ensureCloudSection() {
    if ($('#cloud-new')) return;
    var sec = document.createElement('section');
    sec.className = 'sec'; sec.id = 'cloud-new'; sec.style.display = 'none';
    sec.innerHTML = '<h2><span class="bar"></span>✨ جديد من الإدارة</h2>'
      + '<p class="la-sub">قصص ومحتوى تنشره الإدارة ويصل لكل الزوار فوراً.</p>'
      + '<div class="la-grid" id="cloudGrid"></div>';
    var lib = $('#library');
    if (lib && lib.parentNode) lib.parentNode.insertBefore(sec, lib);
    else document.body.appendChild(sec);
  }
  function renderCloud() {
    ensureCloudSection();
    var sec = $('#cloud-new'), grid = $('#cloudGrid');
    var pub = cloudItems.filter(function (i) { return i.published; });
    sec.style.display = pub.length ? '' : 'none';
    grid.innerHTML = pub.map(function (i) {
      var cover = i.coverData
        ? '<img class="la-cover" src="' + i.coverData + '" alt="">'
        : '<div class="la-cover la-cover-emoji">' + ({ picture: '🖼️', pdf: '📕', epub: '📗', zip: '🗂️', novel: '📖', audio: '🎧', video: '🎬' }[i.type] || '⭐') + '</div>';
      return '<article class="la-card">' + cover
        + '<h3>' + esc(i.title) + '</h3>'
        + '<p class="la-meta">' + esc(TYPES[i.type] || i.type) + (i.ageMin ? ' · ' + i.ageMin + '–' + i.ageMax + ' سنة' : '') + '</p>'
        + '<p class="la-desc">' + esc(i.desc || '') + '</p>'
        + '<button class="btn btn-primary" type="button" data-cloud-open="' + i.id + '">افتح</button></article>';
    }).join('');
    grid.querySelectorAll('[data-cloud-open]').forEach(function (b) {
      b.addEventListener('click', function () { openCloudItem(b.getAttribute('data-cloud-open')); });
    });
  }
  function applySettings() {
    var old = $('#v4Announce'); if (old) old.remove();
    var oldLocal = $('#laAnnounce'); if (oldLocal) oldLocal.remove();
    if (settings.announce) {
      var d = document.createElement('div');
      d.className = 'v4-announce'; d.id = 'laAnnounce'; d.textContent = settings.announce;
      document.body.insertBefore(d, document.body.firstChild);
    }
    var hidden = {};
    (settings.hiddenIds || []).forEach(function (id) { hidden[id] = true; });
    document.querySelectorAll('[data-read]').forEach(function (el) {
      var card = el.closest('article, .card, li, div');
      if (card) card.style.display = hidden[el.getAttribute('data-read')] ? 'none' : '';
    });
  }

  /* ---------- file reconstruction from Firestore chunks ---------- */
  function loadFileBlob(itemId, fileId) {
    var fref = db.collection('lino_content').doc(itemId).collection('files').doc(fileId);
    return fref.get().then(function (fs) {
      var meta = fs.data();
      return fref.collection('chunks').orderBy('n').get().then(function (qs) {
        var parts = [];
        qs.forEach(function (d) {
          var bin = atob(d.data().data), bytes = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          parts.push(bytes);
        });
        return { meta: meta, blob: new Blob(parts, { type: meta.type || 'application/octet-stream' }) };
      });
    });
  }
  function embedUrl(url) {
    var m = /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,})/.exec(url || '');
    if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1];
    m = /vimeo\.com\/(\d+)/.exec(url || '');
    if (m) return 'https://player.vimeo.com/video/' + m[1];
    return '';
  }
  function openCloudItem(id) {
    var item = cloudItems.filter(function (i) { return i.id === id; })[0];
    if (!item) return;
    var old = $('#laViewer'); if (old) old.remove();
    var v = document.createElement('div');
    v.id = 'laViewer'; v.className = 'la-viewer'; v.setAttribute('role', 'dialog');
    v.innerHTML = '<div class="la-viewer-box"><button class="la-close" type="button" aria-label="إغلاق">✕</button>'
      + '<h3>' + esc(item.title) + '</h3><p class="la-meta">' + esc(TYPES[item.type] || '') + '</p>'
      + '<div class="la-viewer-body"><p>جارٍ التحميل…</p></div></div>';
    document.body.appendChild(v);
    v.querySelector('.la-close').addEventListener('click', function () { v.remove(); });
    v.addEventListener('click', function (e) { if (e.target === v) v.remove(); });
    var body = v.querySelector('.la-viewer-body');
    var emb = embedUrl(item.videoUrl);
    if (emb) { body.innerHTML = '<div class="la-video"><iframe src="' + emb + '" allowfullscreen title="' + esc(item.title) + '"></iframe></div>' + (item.desc ? '<p>' + esc(item.desc) + '</p>' : ''); return; }
    if (item.videoUrl) { body.innerHTML = '<p><a class="btn btn-primary" href="' + esc(item.videoUrl) + '" target="_blank" rel="noopener">شاهد الفيديو</a></p>'; return; }
    if (item.text) {
      body.innerHTML = item.text.split(/\n\s*\n/).map(function (p) { return '<p class="la-text">' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
      if (!item.fileCount) return;
    }
    if (!item.fileCount) { if (!item.text) body.innerHTML = '<p>' + esc(item.desc || '') + '</p>'; return; }
    db.collection('lino_content').doc(id).collection('files').orderBy('order').get().then(function (qs) {
      var files = []; qs.forEach(function (d) { files.push({ id: d.id, meta: d.data() }); });
      var chain = Promise.resolve(), html = item.text ? body.innerHTML : '';
      files.forEach(function (f) {
        chain = chain.then(function () { return loadFileBlob(id, f.id); }).then(function (r) {
          var url = URL.createObjectURL(r.blob), t = r.meta.type || '';
          if (t.indexOf('image/') === 0) html += '<img class="la-page-img" src="' + url + '" alt="' + esc(r.meta.name) + '">';
          else if (t.indexOf('audio/') === 0) html += '<audio controls src="' + url + '" style="width:100%"></audio>';
          else if (t.indexOf('video/') === 0) html += '<video controls src="' + url + '" style="width:100%;border-radius:14px"></video>';
          else if (t === 'application/pdf') html += '<iframe class="la-pdf" src="' + url + '" title="' + esc(r.meta.name) + '"></iframe>'
            + '<p><a class="btn btn-primary" href="' + url + '" download="' + esc(r.meta.name) + '">تنزيل ' + esc(r.meta.name) + ' (' + fmtSize(r.meta.size) + ')</a></p>';
          else html += '<p><a class="btn btn-primary" href="' + url + '" download="' + esc(r.meta.name) + '">تنزيل ' + esc(r.meta.name) + ' (' + fmtSize(r.meta.size) + ')</a></p>';
          body.innerHTML = html;
        });
      });
      return chain;
    }).catch(function () { body.innerHTML = '<p>تعذّر تحميل الملف، جرّبوا تاني بعد شوية.</p>'; });
  }

  /* ---------- admin panel (replaces the old local-only panel) ---------- */
  function adminSection() {
    var sec = $('#admin');
    if (!sec) {
      sec = document.createElement('section');
      sec.className = 'sec'; sec.id = 'admin';
      document.body.appendChild(sec);
    }
    return sec;
  }
  function renderAdmin() {
    var sec = adminSection();
    if (setupError) {
      sec.innerHTML = '<h2><span class="bar"></span>🛠️ الإدارة</h2><div class="v4-admin"><div class="warn">'
        + 'إدارة Firebase جاهزة في الكود، لكن قاعدة Firestore لسه مش مفعّلة في مشروع <b>lino-story</b> أو قواعدها لم تُنشر بعد. '
        + 'خطوات التفعيل مرة واحدة موثقة في <b>docs/FIREBASE-ADMIN.md</b> داخل المستودع. الموقع شغال عادي للزوار.</div></div>';
      return;
    }
    if (!user) {
      sec.innerHTML = '<h2><span class="bar"></span>🛠️ إدارة لينو ستوري</h2><div class="v4-admin">'
        + '<p>دخول الإدارة بحساب صاحبة المتجر فقط. أي رفع أو تعديل هنا يسمّع فوراً عند كل الزوار.</p>'
        + '<button class="btn btn-primary" type="button" id="laGoogle">الدخول بحساب Google</button>'
        + '<div class="la-or">أو بالإيميل وكلمة السر</div>'
        + '<input id="laEmail" type="email" placeholder="الإيميل" autocomplete="username">'
        + '<input id="laPass" type="password" placeholder="كلمة السر" autocomplete="current-password">'
        + '<button class="btn" type="button" id="laEmailLogin">دخول</button> '
        + '<button class="btn" type="button" id="laReset">نسيت كلمة السر</button>'
        + '<p class="la-meta" id="laAuthMsg"></p></div>';
      $('#laGoogle').addEventListener('click', function () {
        auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(authErr);
      });
      $('#laEmailLogin').addEventListener('click', function () {
        auth.signInWithEmailAndPassword($('#laEmail').value.trim(), $('#laPass').value).catch(authErr);
      });
      $('#laReset').addEventListener('click', function () {
        var em = $('#laEmail').value.trim();
        if (!em) { $('#laAuthMsg').textContent = 'اكتبي الإيميل الأول.'; return; }
        auth.sendPasswordResetEmail(em).then(function () { $('#laAuthMsg').textContent = 'اتبعت رابط تغيير كلمة السر على الإيميل.'; }).catch(authErr);
      });
      return;
    }
    if (!isAdmin) {
      sec.innerHTML = '<h2><span class="bar"></span>🛠️ الإدارة</h2><div class="v4-admin">'
        + '<p>الحساب ده (' + esc(user.email) + ') مش حساب الإدارة. الإدارة لحساب صاحبة المتجر فقط.</p>'
        + '<button class="btn" type="button" id="laOut">خروج</button></div>';
      $('#laOut').addEventListener('click', function () { auth.signOut(); });
      return;
    }
    var books = Array.isArray(window.BOOKS) ? window.BOOKS : [];
    sec.innerHTML = '<h2><span class="bar"></span>🛠️ إدارة لينو ستوري</h2><div class="v4-admin">'
      + '<p>أهلاً يا جميلة 👑 دخولك بحساب الإدارة، وكل تعديل هنا يسمّع فوراً عند كل الزوار. '
      + '<button class="btn" type="button" id="laOut">خروج</button></p>'
      + '<h3>شريط الإعلان</h3><textarea id="laAnnounceText" rows="2" placeholder="مثال: قصة جديدة كل جمعة!">' + esc(settings.announce || '') + '</textarea>'
      + '<h3>إخفاء قصص من العرض</h3><div class="la-hide-list">'
      + books.map(function (b) {
          var h = (settings.hiddenIds || []).indexOf(String(b.id)) >= 0;
          return '<label class="story-toggle"><input type="checkbox" data-la-hide="' + b.id + '"' + (h ? ' checked' : '') + '> إخفاء «' + esc(b.title) + '»</label>';
        }).join('')
      + '</div><button class="btn btn-primary" type="button" id="laSaveSettings">حفظ ونشر الإعلان والإخفاء</button>'
      + '<h3 id="laFormTitle">رفع محتوى جديد</h3>'
      + '<input type="hidden" id="laEditId">'
      + '<label>العنوان<input id="laTitle" type="text"></label>'
      + '<label>النوع<select id="laType">' + Object.keys(TYPES).map(function (k) { return '<option value="' + k + '">' + TYPES[k] + '</option>'; }).join('') + '</select></label>'
      + '<label>وصف قصير<textarea id="laDesc" rows="2"></textarea></label>'
      + '<div class="la-row"><label>من سن<input id="laAgeMin" type="number" min="2" max="14" value="3"></label>'
      + '<label>إلى سن<input id="laAgeMax" type="number" min="2" max="14" value="12"></label></div>'
      + '<label>نص الرواية / القصة (للنوع النصي)<textarea id="laText" rows="6"></textarea></label>'
      + '<label>رابط فيديو YouTube / Vimeo (للفيديو الكبير)<input id="laVideoUrl" type="url" placeholder="https://…"></label>'
      + '<label>صورة الغلاف (تُضغط تلقائياً)<input id="laCover" type="file" accept="image/*"></label>'
      + '<label>الملفات: صور القصة المصوّرة أو PDF/EPUB/ZIP أو صوت أو فيديو صغير — حد أقصى 10 ميجا للملف على الخطة المجانية'
      + '<input id="laFiles" type="file" multiple></label>'
      + '<label class="story-toggle"><input type="checkbox" id="laPublished" checked> منشور للزوار فوراً</label>'
      + '<div class="la-progress" id="laProgress" style="display:none"><div id="laProgressBar"></div></div>'
      + '<p class="la-meta" id="laMsg"></p>'
      + '<button class="btn btn-primary" type="button" id="laSave">رفع ونشر</button> '
      + '<button class="btn" type="button" id="laCancelEdit" style="display:none">إلغاء التعديل</button>'
      + '<h3>محتوى الإدارة المنشور والمخفي</h3><div id="laList"></div>'
      + '<p class="la-meta">الخطة المجانية Spark: Firestore ‏1 جيجا و50 ألف قراءة و20 ألف كتابة يومياً. '
      + 'تخزين الملفات Cloud Storage بقى محتاج خطة Blaze المدفوعة من فبراير 2026، فالملفات هنا محفوظة مقسّمة داخل Firestore بحد 10 ميجا للملف، '
      + 'والفيديو الكبير برابط خارجي.</p>'
      + '</div>';
    $('#laOut').addEventListener('click', function () { auth.signOut(); });
    $('#laSaveSettings').addEventListener('click', saveSettings);
    $('#laSave').addEventListener('click', saveItem);
    $('#laCancelEdit').addEventListener('click', function () { renderAdmin(); });
    renderAdminList();
  }
  function authErr(e) {
    var m = $('#laAuthMsg');
    var msg = 'حصلت مشكلة في الدخول، جرّبي تاني.';
    if (e && e.code === 'auth/unauthorized-domain') msg = 'النطاق ده لسه مش مضاف في Firebase Authorized domains — خطوة موثقة في docs/FIREBASE-ADMIN.md.';
    else if (e && (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential' || e.code === 'auth/user-not-found')) msg = 'الإيميل أو كلمة السر مش صح.';
    else if (e && e.code === 'auth/popup-closed-by-user') msg = 'نافذة Google اتقفلت قبل إكمال الدخول.';
    if (m) m.textContent = msg; toast(msg);
  }
  function renderAdminList() {
    var list = $('#laList'); if (!list) return;
    list.innerHTML = cloudItems.length ? cloudItems.map(function (i) {
      return '<div class="la-admin-row"><div><b>' + esc(i.title) + '</b> <span class="la-meta">' + esc(TYPES[i.type] || i.type)
        + ' · ' + (i.published ? 'منشور ✅' : 'مخفي 🙈') + (i.fileCount ? ' · ' + i.fileCount + ' ملف' : '') + '</span></div>'
        + '<div><button class="btn" type="button" data-la-edit="' + i.id + '">تعديل</button> '
        + '<button class="btn" type="button" data-la-toggle="' + i.id + '">' + (i.published ? 'إخفاء' : 'نشر') + '</button> '
        + '<button class="btn" type="button" data-la-del="' + i.id + '">حذف</button></div></div>';
    }).join('') : '<p class="la-meta">لسه مفيش محتوى مرفوع من الإدارة.</p>';
    list.querySelectorAll('[data-la-edit]').forEach(function (b) { b.addEventListener('click', function () { fillEdit(b.getAttribute('data-la-edit')); }); });
    list.querySelectorAll('[data-la-toggle]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = cloudItems.filter(function (x) { return x.id === b.getAttribute('data-la-toggle'); })[0];
        db.collection('lino_content').doc(i.id).update({ published: !i.published, updatedAt: Date.now() })
          .then(function () { toast(i.published ? 'اتخفى من الزوار' : 'اتنشر للزوار ✨'); });
      });
    });
    list.querySelectorAll('[data-la-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!window.confirm('حذف المحتوى ده نهائياً من الموقع؟')) return;
        deleteItem(b.getAttribute('data-la-del')).then(function () { toast('اتحذف'); });
      });
    });
  }
  function fillEdit(id) {
    var i = cloudItems.filter(function (x) { return x.id === id; })[0]; if (!i) return;
    $('#laEditId').value = id; $('#laTitle').value = i.title || ''; $('#laType').value = i.type || 'picture';
    $('#laDesc').value = i.desc || ''; $('#laAgeMin').value = i.ageMin || 3; $('#laAgeMax').value = i.ageMax || 12;
    $('#laText').value = i.text || ''; $('#laVideoUrl').value = i.videoUrl || '';
    $('#laPublished').checked = !!i.published;
    $('#laFormTitle').textContent = 'تعديل: ' + i.title;
    $('#laSave').textContent = 'حفظ التعديل ونشره';
    $('#laCancelEdit').style.display = '';
    $('#laMsg').textContent = 'الملفات الحالية باقية؛ اختيار ملفات جديدة يستبدلها.';
    $('#laFormTitle').scrollIntoView({ behavior: 'smooth' });
  }
  function saveSettings() {
    var hidden = [];
    document.querySelectorAll('[data-la-hide]').forEach(function (c) { if (c.checked) hidden.push(c.getAttribute('data-la-hide')); });
    db.collection('lino_settings').doc('public').set({
      announce: $('#laAnnounceText').value.trim(), hiddenIds: hidden, updatedAt: Date.now()
    }).then(function () { toast('اتنشر الإعلان والإخفاء لكل الزوار ✨'); })
      .catch(function () { toast('تعذّر الحفظ، راجعي قواعد Firestore.'); });
  }
  function compressCover(file) {
    return new Promise(function (resolve) {
      if (!file) return resolve('');
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var scale = Math.min(1, 700 / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = function () { resolve(''); };
      img.src = url;
    });
  }
  function compressImageFile(file) {
    if (!file.type || file.type.indexOf('image/') !== 0 || file.size < 400 * 1024) return Promise.resolve(file);
    return new Promise(function (resolve) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var scale = Math.min(1, 1600 / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) {
          resolve(b && b.size < file.size ? new File([b], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }) : file);
        }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { resolve(file); };
      img.src = url;
    });
  }
  function uploadFileChunks(itemRef, file, order, onProgress) {
    return file.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf), total = Math.max(1, Math.ceil(bytes.length / CHUNK));
      var fref = itemRef.collection('files').doc();
      return fref.set({ name: file.name, type: file.type || 'application/octet-stream', size: file.size, chunks: total, order: order })
        .then(function () {
          var chain = Promise.resolve();
          for (var n = 0; n < total; n++) {
            (function (n) {
              chain = chain.then(function () {
                var slice = bytes.subarray(n * CHUNK, Math.min(bytes.length, (n + 1) * CHUNK));
                var bin = '';
                for (var i = 0; i < slice.length; i += 32768) bin += String.fromCharCode.apply(null, slice.subarray(i, i + 32768));
                return fref.collection('chunks').doc(String(n)).set({ n: n, data: btoa(bin) })
                  .then(function () { if (onProgress) onProgress((n + 1) / total); });
              });
            })(n);
          }
          return chain;
        });
    });
  }
  function deleteFiles(itemRef) {
    return itemRef.collection('files').get().then(function (qs) {
      var chain = Promise.resolve();
      qs.forEach(function (f) {
        chain = chain.then(function () {
          return f.ref.collection('chunks').get().then(function (cs) {
            var batch = db.batch();
            cs.forEach(function (c) { batch.delete(c.ref); });
            batch.delete(f.ref);
            return batch.commit();
          });
        });
      });
      return chain;
    });
  }
  function deleteItem(id) {
    var ref = db.collection('lino_content').doc(id);
    return deleteFiles(ref).then(function () { return ref.delete(); });
  }
  function saveItem() {
    var title = $('#laTitle').value.trim();
    var msg = $('#laMsg');
    if (!title) { msg.textContent = 'اكتبي العنوان الأول.'; return; }
    var files = Array.prototype.slice.call($('#laFiles').files || []);
    var tooBig = files.filter(function (f) { return f.size > MAX_FILE; })[0];
    if (tooBig) { msg.textContent = 'الملف «' + tooBig.name + '» أكبر من 10 ميجا، حد الخطة المجانية. الفيديو الكبير ارفعيه برابط YouTube/Vimeo.'; return; }
    var text = $('#laText').value.trim();
    if (text.length > 200000) { msg.textContent = 'النص طويل جداً، الحد 200 ألف حرف.'; return; }
    var editId = $('#laEditId').value;
    var ref = editId ? db.collection('lino_content').doc(editId) : db.collection('lino_content').doc();
    var bar = $('#laProgress'), fill = $('#laProgressBar');
    bar.style.display = ''; fill.style.width = '5%';
    msg.textContent = 'جارٍ الرفع والنشر…';
    compressCover(($('#laCover').files || [])[0]).then(function (coverData) {
      var existing = cloudItems.filter(function (i) { return i.id === editId; })[0];
      var data = {
        title: title, type: $('#laType').value, desc: $('#laDesc').value.trim(),
        ageMin: Number($('#laAgeMin').value) || 3, ageMax: Number($('#laAgeMax').value) || 12,
        text: text, videoUrl: $('#laVideoUrl').value.trim(),
        coverData: coverData || (existing && existing.coverData) || '',
        published: $('#laPublished').checked, updatedAt: Date.now()
      };
      if (!editId) data.createdAt = Date.now();
      if (!files.length && existing) data.fileCount = existing.fileCount || 0;
      return ref.set(data, { merge: true }).then(function () {
        if (!files.length) return null;
        return deleteFiles(ref).then(function () {
          var chain = Promise.resolve();
          files.forEach(function (f, idx) {
            chain = chain.then(function () { return compressImageFile(f); })
              .then(function (cf) {
                return uploadFileChunks(ref, cf, idx, function (p) {
                  fill.style.width = Math.round(((idx + p) / files.length) * 100) + '%';
                });
              });
          });
          return chain.then(function () { return ref.update({ fileCount: files.length }); });
        });
      });
    }).then(function () {
      fill.style.width = '100%';
      toast('اتنشر وسمّع عند كل الزوار ✨');
      renderAdmin();
    }).catch(function (e) {
      bar.style.display = 'none';
      msg.textContent = 'تعذّر الرفع: ' + ((e && e.code) || 'راجعي الاتصال وقواعد Firestore وحدود الخطة المجانية.');
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    ensureCloudSection();
    if (typeof firebase === 'undefined') { setupError = 'sdk'; renderAdmin(); return; }
    try {
      if (!firebase.apps.length) firebase.initializeApp(CONFIG);
      auth = firebase.auth(); db = firebase.firestore();
    } catch (e) { setupError = 'init'; renderAdmin(); return; }
    auth.onAuthStateChanged(function (u) {
      user = u;
      isAdmin = !!(u && u.email === ADMIN_EMAIL && u.emailVerified);
      renderAdmin(); subscribeContent();
    });
    db.collection('lino_settings').doc('public').onSnapshot(function (d) {
      if (d.exists) { settings = d.data(); applySettings(); if (isAdmin) renderAdmin(); }
    }, function () { /* settings not published yet; site keeps working */ });
    subscribeContent();
  }
  var contentUnsub = null;
  function subscribeContent() {
    if (!db) return;
    if (contentUnsub) contentUnsub();
    var q = isAdmin
      ? db.collection('lino_content').orderBy('createdAt', 'desc')
      : db.collection('lino_content').where('published', '==', true);
    contentUnsub = q.onSnapshot(function (qs) {
      var items = [];
      qs.forEach(function (d) { var o = d.data(); o.id = d.id; items.push(o); });
      items.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      cloudItems = items;
      setupError = '';
      renderCloud();
      if (isAdmin) renderAdminList();
    }, function (e) {
      if (e && (e.code === 'permission-denied' || e.code === 'unavailable' || e.code === 'failed-precondition')) {
        setupError = e.code; renderAdmin();
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
