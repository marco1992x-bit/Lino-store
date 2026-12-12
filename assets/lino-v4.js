/* Lino Story v4 — redesign helpers: local admin (honest static limits),
   together reader (picture + text + voice), Mario-style adventure map,
   English UI/titles/synopses. Device-only storage, no tracking, no keys. */
(function () {
  'use strict';
  if (window.__linoV4Init) return; window.__linoV4Init = true;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function books() { return Array.isArray(window.BOOKS) ? window.BOOKS : []; }
  function byId(id) { return books().filter(function (b) { return b.id === Number(id); })[0] || null; }
  function toast(m) { if (typeof window.toast === 'function') window.toast(m); }

  var EN = {
    1: ['Zina and the Ship of Sands', 'A storm uncovers a whole ship buried in the desert. Zina, her falcon and her grandfather\u2019s astrolabe set out to find the legendary Well of Stars and save their oasis.'],
    2: ['Salim and the Self-Drawing Map', 'Salim finds a magical map in his grandfather\u2019s chest. Every night it draws a new path \u2014 and every path teaches him something about courage.'],
    3: ['Roro the Bunny and the Giant Carrot', 'Roro finds a carrot bigger than herself. Alone she cannot move it, but with her friends, teamwork makes the impossible easy.'],
    4: ['Faris and the Trip to the Moon Station', 'Faris dreams of becoming an astronaut. A visit to the planetarium turns into a journey of imagination to the Moon station.'],
    5: ['The Little Moon Learns to Sleep', 'The little Moon loves playing with the stars and never wants to sleep. Mother Sky teaches him a gentle bedtime routine.'],
    6: ['Layla Returns the Trust', 'Layla finds a wallet full of money in the garden, just when she wants a new doll. She chooses honesty and returns it to its owner.'],
    7: ['A Dewdrop Travels the World', 'Nada the dewdrop rises to the sky, rides the clouds, falls as rain and journeys through rivers to the sea \u2014 the water cycle as an adventure.'],
    8: ['The Garden Where Words Grow', 'In her grandmother\u2019s garden, Mariam discovers that written words can be planted. Kind words bloom; hurtful words grow thorns.'],
    9: ['Aladdin and the Magic Lamp', 'Aladdin finds a magic lamp and learns that kindness and honesty are worth more than any treasure. An original retelling.'],
    10: ['Ali Baba and the Forty Thieves', 'Ali Baba discovers the thieves\u2019 cave and the words \u201cOpen Sesame\u201d. An original, child-softened retelling.'],
    11: ['Little Red Riding Hood', 'Layla walks through the forest to her grandmother\u2019s house and learns never to talk to strangers or leave the safe path.'],
    12: ['Sleeping Beauty', 'A princess sleeps for a hundred years until love and loyalty break the spell. An original retelling.'],
    13: ['Puss in Boots', 'A clever cat in tall boots and a feathered hat uses his wit to help his owner. An original retelling.'],
    14: ['Cinderella', 'Kind, patient Cinderella loses her glass slipper at the ball \u2014 and her goodness is finally rewarded. An original retelling.'],
    15: ['Snow White and the Seven Dwarfs', 'Snow White finds a home with the seven dwarfs in the forest, where kindness triumphs over jealousy. An original retelling.'],
    16: ['Jack and the Giant Beanstalk', 'Jack trades his cow for magic beans, and a beanstalk grows all the way to the clouds. An original retelling.'],
    17: ['Sinbad and the Wondrous Island', 'Sinbad the sailor lands on an island that starts to move \u2014 because it is not an island at all!'],
    18: ['The Tortoise and the Hare', 'The hare is fast but naps on the way; the tortoise never stops. Perseverance beats pride.']
  };

  /* ---------- header buttons: language + admin ---------- */
  var topIn = $('.top-in');
  var lang = lsGet('lino4_lang', 'ar');
  if (topIn && !$('#v4LangBtn')) {
    var lb = document.createElement('button');
    lb.id = 'v4LangBtn'; lb.type = 'button'; lb.className = 'v4-head-btn';
    lb.textContent = lang === 'en' ? '🌐 العربية' : '🌐 English';
    lb.addEventListener('click', function () {
      lang = lang === 'en' ? 'ar' : 'en'; lsSet('lino4_lang', lang); applyLang();
    });
    topIn.appendChild(lb);
    var ab = document.createElement('a');
    ab.href = '#admin'; ab.className = 'v4-head-btn'; ab.id = 'v4AdminBtn';
    ab.textContent = '🛠️ الإدارة'; ab.style.textDecoration = 'none';
    topIn.appendChild(ab);
  }

  /* ---------- 5. Local admin (static-site honest limits) ---------- */
  var admin = lsGet('lino4_admin', { announce: '', hidden: {}, featured: '' });
  function applyAdmin() {
    var old = $('#v4Announce'); if (old) old.remove();
    if (admin.announce) {
      var d = document.createElement('div');
      d.className = 'v4-announce'; d.id = 'v4Announce'; d.textContent = admin.announce;
      var main = $('main.wrap'); if (main) main.insertBefore(d, main.firstChild);
    }
    $$('#grid .card').forEach(function (card) {
      var btn = card.querySelector('[data-listen],[data-open],[data-book]');
      var id = btn ? (btn.getAttribute('data-listen') || btn.getAttribute('data-open') || btn.getAttribute('data-book')) : null;
      if (id) card.style.display = admin.hidden[id] ? 'none' : '';
    });
  }
  function buildAdmin() {
    if ($('#admin')) return;
    var sec = document.createElement('section');
    sec.className = 'sec'; sec.id = 'admin';
    var toggles = books().map(function (b) {
      return '<label class="story-toggle"><input type="checkbox" data-hide="' + b.id + '"' + (admin.hidden[b.id] ? ' checked' : '') + '> إخفاء «' + esc(b.title) + '» من العرض على هذا الجهاز</label>';
    }).join('');
    sec.innerHTML = '<h2><span class="bar"></span>🛠️ الإدارة</h2><div class="v4-admin">'
      + '<div class="warn"><b>بصراحة:</b> هذا الموقع ثابت على GitHub Pages، فلا توجد هنا إدارة سحابية آمنة ولا رفع قصص ولا مزامنة تلقائية لكل الزوار — الإدارة الكاملة (رفع، تعديل، نشر فوري) موجودة في متجر لينو ستوري الأصلي في Muse. '
      + 'اللوحة دي <b>إدارة محلية على هذا الجهاز فقط</b>: تعديلاتها تظهر هنا ولا تُنشر للزوار، وليست محمية بكلمة سر لأن أي كلمة سر في كود موقع ثابت تكون مكشوفة.</div>'
      + '<label for="v4AnnounceText">شريط إعلان يظهر أعلى الموقع (على هذا الجهاز)</label>'
      + '<textarea id="v4AnnounceText" rows="2" placeholder="مثال: قصة جديدة كل جمعة!">' + esc(admin.announce || '') + '</textarea>'
      + '<label>إظهار / إخفاء القصص من العرض (على هذا الجهاز)</label>' + toggles
      + '<div class="row"><button class="btn btn-primary" type="button" id="v4AdminSave">حفظ على هذا الجهاز</button>'
      + '<button class="btn btn-ghost" type="button" id="v4AdminExport">تصدير الإعدادات JSON</button>'
      + '<button class="btn btn-ghost" type="button" id="v4AdminReset">إعادة تعيين</button></div>'
      + '<p style="font-weight:700">للتعديل الحقيقي المنشور لكل الزوار: عدّلي في المتجر الأصلي ثم اطلبي إعادة نشر نسخة GitHub، أو اطلبي ربط إدارة سحابية (خادم/قاعدة بيانات) كمرحلة منفصلة.</p>'
      + '</div>';
    var about = $('#about');
    if (about) about.parentNode.insertBefore(sec, about);
    else { var f = $('footer'); if (f) f.parentNode.insertBefore(sec, f); }
    $('#v4AdminSave').addEventListener('click', function () {
      admin.announce = $('#v4AnnounceText').value.trim();
      admin.hidden = {};
      $$('[data-hide]', sec).forEach(function (c) { if (c.checked) admin.hidden[c.getAttribute('data-hide')] = true; });
      lsSet('lino4_admin', admin); applyAdmin(); toast('حُفظت إعدادات الإدارة المحلية على هذا الجهاز 🛠️');
    });
    $('#v4AdminReset').addEventListener('click', function () {
      admin = { announce: '', hidden: {}, featured: '' }; lsSet('lino4_admin', admin);
      sec.remove(); buildAdmin(); applyAdmin(); toast('أُعيد تعيين الإدارة المحلية');
    });
    $('#v4AdminExport').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(admin, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = 'lino-story-local-admin.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    });
  }

  /* ---------- 2. Together reader ---------- */
  function decorateTogether() {
    var reader = $('#reader'); if (!reader || !window.currentBook) return;
    if ($('#v4TogetherBtn')) { if (lang === 'en') injectEnglishSummary(reader); return; }
    var tools = $('.v2-tools', reader) || $('.reader-tools', reader) || $('#readerBody');
    if (!tools) return;
    var bar = document.createElement('div'); bar.className = 'v4-together-bar';
    bar.innerHTML = '<button class="btn btn-primary" type="button" id="v4TogetherBtn">🎧 اقرأ واسمع وشوف الصورة مع بعض</button>'
      + (lang === 'en' ? '<button class="btn btn-ghost" type="button" id="v4EnListen">🔊 Listen in English (summary)</button>' : '');
    tools.parentNode.insertBefore(bar, tools.nextSibling);
    $('#v4TogetherBtn').addEventListener('click', function () {
      reader.classList.add('together');
      if (typeof window.playBook === 'function' && window.currentBook) {
        var audio = $('#storyAudio');
        if (!(audio && window.playingId === window.currentBook.id && !audio.paused)) window.playBook(window.currentBook);
      }
      var card = $('.page-card', reader); if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast(lang === 'en' ? 'Picture, text and voice together 🎧' : 'الصورة والكتابة والصوت مع بعض 🎧');
    });
    var en = $('#v4EnListen');
    if (en) en.addEventListener('click', function () { speakEnglish(window.currentBook); });
    if (lang === 'en') injectEnglishSummary(reader);
  }
  function injectEnglishSummary(reader) {
    var b = window.currentBook; if (!b || !EN[b.id] || $('#v4EnSummary')) return;
    var d = document.createElement('div'); d.id = 'v4EnSummary';
    d.style.cssText = 'background:#eef7ff;border:3px solid #b3e5fc;border-radius:22px;padding:16px 18px;margin:14px 0;font-weight:700;line-height:1.8';
    d.innerHTML = '<b>' + esc(EN[b.id][0]) + '</b><p>' + esc(EN[b.id][1]) + '</p>'
      + '<p><small>Full story text and recorded narration are in Arabic; the English summary can be read aloud with the button above.</small></p>';
    var body = $('#readerBody'); if (body) body.insertBefore(d, body.firstChild);
  }
  function speakEnglish(b) {
    if (!b || !EN[b.id] || !('speechSynthesis' in window)) { toast('English voice is not available on this device'); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(EN[b.id][0] + '. ' + EN[b.id][1]);
    u.lang = 'en-US';
    var v = speechSynthesis.getVoices().filter(function (x) { return /^en/i.test(x.lang); })[0];
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  /* card button: open + together */
  function decorateCards() {
    $$('#grid .card').forEach(function (card) {
      if (card.querySelector('[data-together]')) return;
      var l = card.querySelector('[data-listen]'); if (!l) return;
      var id = l.getAttribute('data-listen');
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'btn btn-magic'; btn.setAttribute('data-together', id);
      btn.textContent = lang === 'en' ? '🎧 Read + Listen + See' : '🎧 اقرأ واسمع وشوف';
      var actions = card.querySelector('.card-actions') || card;
      actions.appendChild(btn);
    });
    applyAdmin();
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-together]');
    if (!t) return;
    var b = byId(t.getAttribute('data-together')); if (!b) return;
    if (typeof window.openBook === 'function') window.openBook(b);
    setTimeout(function () {
      var reader = $('#reader'); if (reader) reader.classList.add('together');
      decorateTogether();
      if (typeof window.playBook === 'function') window.playBook(b);
    }, 60);
  });

  /* ---------- 3. Mario-style adventure map ---------- */
  var mapState = lsGet('lino4_map', { done: {} });
  function mapProgress() {
    var g = lsGet('lino2_games_progress', {});
    var read = g.read || {}, missions = g.missions || {};
    return { read: read, missions: missions };
  }
  function nodeDone(id) {
    var p = mapProgress();
    return !!(mapState.done[id] || p.missions[id]);
  }
  function buildMap() {
    if ($('#adventure-map')) return;
    var sec = document.createElement('section');
    sec.className = 'sec v4-map-sec'; sec.id = 'adventure-map';
    var worlds = ['🌈 عالم الصغار', '🚀 عالم المغامرين', '🏰 عالم الأبطال', '🌙 وادي قبل النوم', '🗺️ جزيرة الكنوز', '⭐ قمة النجوم'];
    var bs = books().slice(0, 18);
    var unlockedUpTo = 0;
    bs.forEach(function (b, i) { if (nodeDone(b.id)) unlockedUpTo = Math.max(unlockedUpTo, i + 1); });
    var html = '<h2><span class="bar"></span>🗺️ خريطة مغامرات لينو</h2>'
      + '<p class="sec-lead" style="font-weight:800">امشِ على الطريق المتعرج من مرحلة لمرحلة: افتح القصة، اقرأها أو اسمعها، وأنهِ مهمتها لتفتح المرحلة اللي بعدها وتجمع النجوم ⭐</p>'
      + '<div style="text-align:center"><img class="v4-map-hero" src="assets/logo.webp" alt="لينو بالجاكيت الوردي على خريطة المغامرات"></div>'
      + '<div class="v4-map"><svg class="path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M20,2 C85,10 15,22 80,32 C15,42 85,54 20,64 C85,74 15,86 70,98"/></svg>';
    bs.forEach(function (b, i) {
      if (i % 3 === 0) html += '<div class="v4-world-label">' + worlds[Math.floor(i / 3)] + '</div>';
      var done = nodeDone(b.id), locked = i > unlockedUpTo && !done;
      var current = i === unlockedUpTo && !done;
      html += '<div class="v4-node-row"><button type="button" class="v4-node' + (done ? ' done' : '') + (locked ? ' locked' : '') + (current ? ' current' : '') + '" data-node="' + b.id + '" ' + (locked ? 'disabled aria-disabled="true"' : '') + ' aria-label="مرحلة ' + (i + 1) + ': ' + esc(b.title) + '">'
        + (locked ? '🔒' : done ? '⭐' : (i + 1)) + '<small>' + esc(lang === 'en' && EN[b.id] ? EN[b.id][0] : b.title) + '</small></button></div>';
    });
    html += '</div><div class="v4-map-legend"><span>⭐ مرحلة منجزة</span><span>🔢 مرحلة مفتوحة</span><span>🔒 أكمل اللي قبلها لتفتحها</span>'
      + '<span>نجوم الخريطة: ' + Object.keys(mapState.done).length * 3 + ' ⭐</span></div>';
    sec.innerHTML = html;
    var play = $('#play');
    if (play) play.parentNode.insertBefore(sec, play);
    else { var f = $('footer'); if (f) f.parentNode.insertBefore(sec, f); }
    sec.addEventListener('click', function (e) {
      var n = e.target.closest && e.target.closest('[data-node]'); if (!n || n.disabled) return;
      var b = byId(n.getAttribute('data-node')); if (!b) return;
      if (typeof window.openBook === 'function') window.openBook(b);
      setTimeout(function () {
        var reader = $('#reader'); if (reader) reader.classList.add('together');
        decorateTogether();
        if (!nodeDone(b.id)) {
          var bar = $('.v4-together-bar');
          if (bar && !$('#v4MissionBtn')) {
            var mb = document.createElement('button');
            mb.type = 'button'; mb.className = 'btn btn-magic'; mb.id = 'v4MissionBtn';
            mb.textContent = '🏁 أنهيت مهمة المرحلة';
            mb.addEventListener('click', function () {
              mapState.done[b.id] = true; lsSet('lino4_map', mapState);
              if (typeof window.award === 'function') window.award('map-' + b.id, 3, 'أنهيت مرحلة في خريطة المغامرات');
              toast('برافو! فتحت المرحلة اللي بعدها ⭐');
              var old = $('#adventure-map'); if (old) old.remove(); buildMap();
              mb.remove();
            });
            bar.appendChild(mb);
          }
        }
      }, 80);
    });
  }

  /* ---------- 4. English version (UI + titles + synopses + EN voice) ---------- */
  var DICT = {
    'لينو ستوري': 'Lino Story', 'قصص مصوّرة وصوتية للأطفال': 'Picture & audio stories for kids',
    'اصنع قصة': 'Make a story', 'اسمع': 'Listen', 'العب': 'Play', 'لوّن': 'Color', 'الباقات': 'Bundles',
    'المكتبة': 'Library', 'عنّا': 'About', 'المكتبة متاحة': 'Library available', 'ثبّت التطبيق': 'Install app',
    'تصفّح المكتبة': 'Browse the library', '✨ اصنع قصتي': '✨ Make my story',
    'قصة مصوّرة وصوتية': 'picture & audio stories', 'صفحة قصة': 'story pages', 'سنة': 'years old',
    'اصنع قصتك مع لينو': 'Make your story with Lino', 'القصص الصوتية': 'Audio stories',
    'عروض وباقات القصص': 'Story bundles & offers', 'مكتبة القصص': 'Story library',
    'العب واجمع النجوم مع لينو': 'Play & collect stars with Lino', 'عن لينو ستوري': 'About Lino Story',
    'الرئيسية': 'Home', '✨ اصنع قصة': '✨ Make', '🎧 اسمع': '🎧 Listen', '⭐ العب': '⭐ Play',
    'اسمع القصة': 'Listen', 'اقرأ القصة': 'Read', 'كمّل من حيث وقفت 📖': 'Continue where you left off 📖'
  };
  var originals = new WeakMap();
  function translateNode(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      var t = n.textContent.trim(); if (!t) return;
      if (!originals.has(n)) originals.set(n, n.textContent);
      if (lang === 'en') {
        if (DICT[t]) n.textContent = n.textContent.replace(t, DICT[t]);
        books().forEach(function (b) {
          if (EN[b.id] && t === b.title) n.textContent = n.textContent.replace(t, EN[b.id][0]);
        });
      } else {
        n.textContent = originals.get(n);
      }
    });
  }
  function applyLang() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'ar';
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    var lb = $('#v4LangBtn'); if (lb) lb.textContent = lang === 'en' ? '🌐 العربية' : '🌐 English';
    var ab = $('#v4AdminBtn'); if (ab) ab.textContent = lang === 'en' ? '🛠️ Admin' : '🛠️ الإدارة';
    translateNode(document.body);
    var old = $('#adventure-map'); if (old) old.remove(); buildMap();
    decorateCards();
    var tb = $('.v4-together-bar'); if (tb) tb.remove(); decorateTogether();
    if (lang === 'en') toast('English: interface, titles & summaries. Full story text and narration stay in Arabic.');
  }

  /* ---------- boot + observers ---------- */
  function boot() { buildAdmin(); buildMap(); decorateCards(); applyAdmin(); if (lang === 'en') applyLang(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  var grid = $('#grid');
  if (grid && 'MutationObserver' in window) {
    var pending = false;
    new MutationObserver(function () {
      if (pending) return; pending = true;
      setTimeout(function () { pending = false; decorateCards(); if (lang === 'en') translateNode(grid); }, 120);
    }).observe(grid, { childList: true });
  }
  var reader = $('#reader');
  if (reader && 'MutationObserver' in window) {
    var rp = false;
    new MutationObserver(function () {
      if (rp) return; rp = true;
      setTimeout(function () { rp = false; decorateTogether(); }, 120);
    }).observe(reader, { childList: true, subtree: true });
  }
})();
