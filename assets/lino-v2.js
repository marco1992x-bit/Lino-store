/* Lino Story v2 — phase 1 fixes + phase 2 reading.
   Everything is stored only on this device (localStorage lino2_*).
   No tracking, no child data collection, no API keys. */
(function () {
  'use strict';
  if (typeof BOOKS === 'undefined') return;
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('lino2_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('lino2_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  window.LinoStore = LS;

  /* ---------- 8. Automatic counts ---------- */
  var totalPages = BOOKS.reduce(function (n, b) { return n + b.pages.length; }, 0);
  var sb = document.getElementById('statBooks'), sp = document.getElementById('statPages');
  if (sb) sb.textContent = arNum(BOOKS.length);
  if (sp) sp.textContent = arNum(totalPages);

  /* ---------- 3. Persist stars / badges / favorites / last page ---------- */
  var saved = LS.get('progress', null);
  if (saved) {
    if (typeof saved.stars === 'number') stars = saved.stars;
    if (saved.awarded) awarded = saved.awarded;
    if (saved.favorites) favorites = saved.favorites;
  }
  function saveProgress() {
    LS.set('progress', { stars: stars, awarded: awarded, favorites: favorites });
  }
  var origAward = window.award;
  window.award = function (key, points, label) { origAward(key, points, label); saveProgress(); };
  /* memory game mutates stars directly; persist on any badge render */
  var origRenderBadges = renderBadges;
  renderBadges = function () { origRenderBadges(); saveProgress(); };
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-fav]')) setTimeout(saveProgress, 0);
  }, true);
  renderBadges(); renderGrid();

  function saveLast() {
    if (currentBook) LS.set('last', { id: currentBook.id, page: currentPage, at: Date.now() });
  }
  var origGoPage = goPage;
  goPage = function (i) { origGoPage(i); saveLast(); decorateReader(); };

  /* Continue where you left off */
  function renderContinue() {
    var last = LS.get('last', null);
    var old = document.getElementById('continueCard'); if (old) old.remove();
    if (!last) return;
    var b = bookById(last.id); if (!b) return;
    var card = document.createElement('div');
    card.className = 'continue-card'; card.id = 'continueCard';
    card.innerHTML = '<img src="' + (b.cover || 'assets/logo.webp') + '" alt="غلاف ' + esc(b.title) + '">'
      + '<div><h3>كمّل من حيث وقفت 📖</h3><p>«' + esc(b.title) + '» — الصفحة '
      + arNum(Math.min(last.page + 1, b.pages.length)) + ' من ' + arNum(b.pages.length) + '</p>'
      + '<button class="btn btn-primary" type="button" id="continueBtn">▶️ كمّل القراءة</button></div>';
    var today = document.getElementById('today');
    if (today) today.parentNode.insertBefore(card, today);
    document.getElementById('continueBtn').addEventListener('click', function () {
      openBook(b); if (last.page > 0) goPage(Math.min(last.page, b.pages.length - 1));
    });
  }
  renderContinue();

  /* ---------- 5. Mobile back button closes the story ---------- */
  var readerPushed = false, closingViaPop = false;
  var origOpenBook = openBook, origCloseBook = closeBook;
  openBook = function (book) {
    var wasOpen = reader.classList.contains('open');
    origOpenBook(book); saveLast(); decorateReader();
    if (!wasOpen) {
      try { history.pushState({ linoReader: book.id }, '', '#story-' + book.id); readerPushed = true; } catch (e) {}
    } else {
      try { history.replaceState({ linoReader: book.id }, '', '#story-' + book.id); } catch (e) {}
    }
  };
  closeBook = function () {
    if (readerPushed && !closingViaPop) {
      readerPushed = false;
      history.back(); /* popstate handler performs the actual close */
      return;
    }
    readerPushed = false;
    origCloseBook(); renderContinue();
  };
  window.addEventListener('popstate', function () {
    if (reader.classList.contains('open')) {
      closingViaPop = true; readerPushed = false;
      origCloseBook(); renderContinue();
      closingViaPop = false;
    }
  });

  /* ---------- 7. TTS stop button + Arabic voice warning ---------- */
  function arabicVoice() {
    if (!('speechSynthesis' in window)) return null;
    return speechSynthesis.getVoices().filter(function (v) { return /^ar/i.test(v.lang); })[0] || null;
  }
  var origSpeak = speakText;
  speakText = function (text) {
    if (!('speechSynthesis' in window)) { origSpeak(text); return; }
    if (!arabicVoice()) {
      toast('لا يوجد صوت عربي على هذا الجهاز — جرّب صوت الراوي المسجّل في القصة، أو نزّل صوتًا عربيًا من إعدادات الجهاز.');
    }
    origSpeak(text); showTtsStop();
  };
  function showTtsStop() {
    if (document.getElementById('ttsStopBtn')) return;
    var btn = document.createElement('button');
    btn.id = 'ttsStopBtn'; btn.type = 'button'; btn.className = 'btn btn-primary';
    btn.textContent = '⏹️ أوقف قراءة صوت الجهاز';
    btn.style.cssText = 'position:fixed;inset-inline:16px;bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:95;min-height:56px';
    btn.addEventListener('click', function () {
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      btn.remove();
    });
    document.body.appendChild(btn);
    var iv = setInterval(function () {
      if (!('speechSynthesis' in window) || !speechSynthesis.speaking) { btn.remove(); clearInterval(iv); }
    }, 800);
  }
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = function () { speechSynthesis.getVoices(); };

  /* ---------- Phase 2: comprehension questions (2 per story) ---------- */
  var QUIZ = {
    1: [['ما الذي كشفته العاصفة في الصحراء؟', ['سفينة مدفونة في الرمال', 'قلعة من الذهب', 'بحيرة كبيرة'], 0],
        ['لماذا كانت زينة خائفة على الواحة؟', ['لأن الآبار بدأت تجف', 'لأن الصقر ضاع', 'لأن المدرسة أُغلقت'], 0]],
    2: [['متى تظهر الرسوم على خريطة سليم؟', ['في الليل', 'في الصباح فقط', 'عند المطر'], 0],
        ['أين وجد سليم الخريطة؟', ['في صندوق جدّه القديم', 'في الحديقة', 'في السوق'], 0]],
    3: [['ما مشكلة رورو مع الجزرة؟', ['كانت عملاقة أكبر منها', 'كانت صغيرة جدًا', 'اختفت فجأة'], 0],
        ['ما الدرس من القصة؟', ['التعاون يجعل الصعب سهلًا', 'لا نأكل الجزر', 'السرعة أهم شيء'], 0]],
    4: [['ما حلم فارس؟', ['أن يصير رائد فضاء', 'أن يصير طباخًا', 'أن يطير كالطيور'], 0],
        ['أين بدأت رحلة فارس؟', ['في القبة السماوية', 'في البحر', 'في الغابة'], 0]],
    5: [['لماذا لا يريد القمر الصغير النوم؟', ['يحب اللعب مع النجوم', 'يخاف من الظلام', 'ليس متعبًا أبدًا'], 0],
        ['من يعلّم القمر النوم؟', ['أمه السماء', 'الشمس', 'النجوم'], 0]],
    6: [['ماذا وجدت ليلى في الحديقة؟', ['محفظة فيها مال', 'دمية جديدة', 'كتابًا قديمًا'], 0],
        ['ماذا فعلت ليلى بالمحفظة؟', ['ردّت الأمانة لصاحبها', 'اشترت الدمية', 'خبّأتها'], 0]],
    7: [['أين تعيش قطرة ندى في البداية؟', ['على ورقة وردة', 'في البحر', 'على جبل'], 0],
        ['من يحمل ندى إلى السماء؟', ['الشمس', 'الريح وحدها', 'طائر'], 0]],
    8: [['ماذا ينمو في حديقة جدّة مريم؟', ['الكلمات', 'التفاح فقط', 'النجوم'], 0],
        ['كيف تزرع مريم الكلمات؟', ['تكتبها على الورق وتزرعها', 'ترميها في الماء', 'تغني لها'], 0]],
    9: [['ما الشيء العجيب الذي وجده علاء الدين؟', ['مصباح عجيب', 'مفتاح ذهبي', 'سفينة'], 0],
        ['ما أهم ما تعلّمه علاء الدين؟', ['الطيبة والصدق أهم من الكنوز', 'المال يشتري كل شيء', 'لا نثق بأحد'], 0]],
    10: [['ما الكلمات التي تفتح المغارة؟', ['افتح يا سمسم', 'افتح يا باب', 'يا مغارة افتحي'], 0],
         ['من هو بطل القصة؟', ['علي بابا', 'سندباد', 'جاك'], 0]],
    11: [['إلى أين ذهبت ليلى؟', ['إلى بيت جدتها', 'إلى السوق', 'إلى المدرسة'], 0],
         ['ما الدرس من القصة؟', ['لا نكلم الغرباء ولا نترك الطريق الآمن', 'نركض في الغابة', 'نلبس الأحمر دائمًا'], 0]],
    12: [['كم نامت الأميرة في الحكاية؟', ['مئة سنة', 'يومًا واحدًا', 'أسبوعًا'], 0],
         ['ما الذي أيقظ الأميرة؟', ['الحب والوفاء', 'صوت عالٍ', 'المطر'], 0]],
    13: [['ماذا يلبس القط في القصة؟', ['حذاءً طويلًا وقبعة بريشة', 'نظارة شمسية', 'معطفًا أحمر'], 0],
         ['كيف ساعد القط صاحبه؟', ['بذكائه وحيلته', 'بقوته', 'بالمال'], 0]],
    14: [['ماذا فقدت سندريلا في الحفل؟', ['حذاءها الزجاجي', 'تاجها', 'كتابها'], 0],
         ['ما صفة سندريلا الجميلة؟', ['الطيبة والصبر', 'السرعة', 'الغناء'], 0]],
    15: [['مع من عاشت بياض الثلج في الغابة؟', ['الأقزام السبعة', 'الذئب', 'الأميرة النائمة'], 0],
         ['ما الدرس من القصة؟', ['الطيبة تنتصر على الغيرة', 'لا نأكل التفاح', 'ننام كثيرًا'], 0]],
    16: [['بماذا استبدل جاك بقرته؟', ['حفنة فاصوليا سحرية', 'كيس ذهب', 'حصان'], 0],
         ['إلى أين وصلت شجرة الفاصوليا؟', ['إلى السحاب', 'إلى البحر', 'إلى السوق'], 0]],
    17: [['لماذا تحرّكت الجزيرة تحت سندباد؟', ['لأنها لم تكن جزيرة حقيقية', 'بسبب الزلزال', 'بسبب الريح'], 0],
         ['ما مهنة سندباد؟', ['بحّار ورحّالة', 'فلاح', 'معلّم'], 0]],
    18: [['من فاز في السباق؟', ['السلحفاة', 'الأرنب', 'لم يفز أحد'], 0],
         ['ما درس القصة؟', ['المثابرة تتفوق على الغرور', 'النوم مفيد في السباق', 'الأسرع يفوز دائمًا'], 0]]
  };

  /* ---------- Reader decoration: share, bedtime, quiz, sentences ---------- */
  function decorateReader() {
    if (!currentBook) return;
    var b = currentBook;
    /* split page text into sentences for highlighting */
    var p = readerBody.querySelector('.page-text p');
    if (p && !p.dataset.split) {
      var parts = p.textContent.split(/(?<=[.!؟…])\s+/).filter(Boolean);
      if (parts.length > 1) {
        p.innerHTML = parts.map(function (s, i) {
          return '<span class="sentence" data-s="' + i + '">' + esc(s) + '</span>';
        }).join(' ');
      }
      p.dataset.split = '1';
    }
    if (readerBody.querySelector('.v2-tools')) return;
    var tools = document.createElement('div');
    tools.className = 'v2-tools';
    tools.innerHTML = '<button class="btn btn-ghost" type="button" id="shareBtn">🔗 شارك القصة</button>'
      + '<button class="btn btn-ghost" type="button" id="bedtimeBtn">🌙 قائمة وقت النوم</button>'
      + '<button class="btn btn-ghost" type="button" id="followBtn" aria-pressed="' + followOn + '">'
      + (followOn ? '✅ التظليل والتقليب التلقائي يعملان' : '🎧 تظليل الجملة وتقليب تلقائي مع الراوي') + '</button>';
    var hero = readerBody.querySelector('.reader-hero');
    if (hero) hero.parentNode.insertBefore(tools, hero.nextSibling);
    document.getElementById('shareBtn').addEventListener('click', function () { shareBook(b); });
    document.getElementById('bedtimeBtn').addEventListener('click', startBedtime);
    document.getElementById('followBtn').addEventListener('click', function () {
      followOn = !followOn; LS.set('follow', followOn); decorateReaderRefresh();
      toast(followOn ? 'شغّل صوت الراوي وستُظلَّل الجملة وتُقلب الصفحة تلقائيًا 🎧' : 'أُوقف التظليل والتقليب التلقائي');
    });
    /* quiz at the end */
    if (currentPage === b.pages.length - 1 && QUIZ[b.id] && !readerBody.querySelector('.quiz2')) {
      var qz = document.createElement('div'); qz.className = 'quiz2';
      qz.innerHTML = '<h3>💬 سؤالان عن القصة</h3>' + QUIZ[b.id].map(function (q, qi) {
        return '<div class="q"><p>' + arNum(qi + 1) + '. ' + esc(q[0]) + '</p><div class="opts">'
          + q[1].map(function (o, oi) {
            return '<button type="button" data-q="' + qi + '" data-o="' + oi + '">' + esc(o) + '</button>';
          }).join('') + '</div><div class="fb" id="qfb' + qi + '"></div></div>';
      }).join('');
      var nav = readerBody.querySelector('.reader-nav');
      if (nav) nav.parentNode.insertBefore(qz, nav);
      qz.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-q]'); if (!btn) return;
        var qi = Number(btn.dataset.q), oi = Number(btn.dataset.o);
        var right = QUIZ[b.id][qi][2] === oi;
        btn.classList.add(right ? 'right' : 'try');
        document.getElementById('qfb' + qi).textContent = right
          ? 'برافو! إجابة صحيحة ⭐' : 'محاولة جميلة! جرّب إجابة أخرى 💛';
        if (right) window.award('quiz2-' + b.id + '-' + qi, 2, 'أجبت عن سؤال فهم');
      });
    }
  }
  function decorateReaderRefresh() {
    var t = readerBody.querySelector('.v2-tools'); if (t) t.remove();
    decorateReader();
  }
  window.LinoDecorateReader = decorateReader;

  function shareBook(b) {
    var url = location.origin + location.pathname + '#story-' + b.id;
    var data = { title: b.title + ' — لينو ستوري', text: 'اقرأ واسمع «' + b.title + '» مع لينو ستوري', url: url };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () { toast('نُسخ رابط القصة 🔗 شاركه مع من تحب'); });
    } else toast(url);
  }

  /* Bedtime playlist: calm stories queue, auto-advance on ended */
  var bedtimeQueue = [];
  function startBedtime() {
    var calm = [5, 12, 14, 11, 15].map(bookById).filter(Boolean);
    bedtimeQueue = calm.slice(1);
    toast('🌙 قائمة وقت النوم بدأت: ' + calm.map(function (x) { return x.title; }).join('، '));
    playBook(calm[0]);
  }
  audio.addEventListener('ended', function () {
    if (bedtimeQueue.length) { var next = bedtimeQueue.shift(); playBook(next); }
  });

  /* Sentence highlighting + auto page turn, timed to the recording.
     Timing model: the narration reads the pages in order, so elapsed
     fraction maps to cumulative page-text length. This is an estimate
     calibrated per story by its real duration, not word-level alignment. */
  var followOn = LS.get('follow', true);
  audio.addEventListener('timeupdate', function () {
    if (!followOn || !currentBook || playingId !== currentBook.id || !audio.duration) return;
    var b = currentBook;
    var lens = b.pages.map(function (t) { return Math.max(t.length, 1); });
    var total = lens.reduce(function (a, c) { return a + c; }, 0);
    var pos = (audio.currentTime / audio.duration) * total;
    var acc = 0, page = 0, within = 0;
    for (var i = 0; i < lens.length; i++) {
      if (pos < acc + lens[i]) { page = i; within = (pos - acc) / lens[i]; break; }
      acc += lens[i]; page = i; within = 1;
    }
    if (page !== currentPage) { goPage(page); return; }
    var spans = readerBody.querySelectorAll('.page-text .sentence');
    if (spans.length) {
      var idx = Math.min(spans.length - 1, Math.floor(within * spans.length));
      spans.forEach(function (s, i) { s.classList.toggle('now', i === idx); });
    }
  });

  /* ---------- Privacy & contact section + footer links ---------- */
  var about = document.getElementById('about');
  if (about && !document.getElementById('privacy')) {
    var sec = document.createElement('section');
    sec.className = 'sec'; sec.id = 'privacy';
    sec.innerHTML = '<h2><span class="bar"></span>الخصوصية والتواصل</h2><div class="privacy-sec">'
      + '<p><b>خصوصية طفلك أولًا:</b> لينو ستوري لا يجمع أي بيانات عن الأطفال، ولا يستخدم إعلانات ولا أدوات تتبّع. '
      + 'النجوم والشارات والمفضلة وآخر صفحة تُحفظ على جهازك فقط، ولا تغادره أبدًا.</p>'
      + '<p>القصص المحفوظة دون اتصال تبقى على جهازك، ويمكنك حذفها من إعدادات المتصفح في أي وقت.</p>'
      + '<p><b>للتواصل:</b> راسلنا عبر صفحة لينو ستوري على GitHub: '
      + '<a href="https://github.com/marco1992x-bit/Lino-store" target="_blank" rel="noopener">github.com/marco1992x-bit/Lino-store</a> '
      + 'أو افتح <a href="privacy.html">صفحة سياسة الخصوصية الكاملة</a>.</p></div>';
    about.parentNode.insertBefore(sec, about.nextSibling);
  }

  /* ---------- Service worker update notice ---------- */
  /* Never show the update bar on the very first visit: the first service
     worker install also fires 'lino-sw-updated', but a first-time visitor
     already has the newest version. Remember the visit on-device only. */
  var hadVisitedBefore = false;
  try {
    hadVisitedBefore = !!localStorage.getItem('lino2_visited');
    localStorage.setItem('lino2_visited', '1');
  } catch (e) { /* storage unavailable: treat as first visit, stay quiet */ }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      if (!hadVisitedBefore) return;
      if (!e.data || e.data.type !== 'lino-sw-updated') return;
      if (document.getElementById('updateBar')) return;
      var bar = document.createElement('div');
      bar.className = 'update-bar'; bar.id = 'updateBar';
      bar.innerHTML = '<span>وصل تحديث جديد للينو ستوري ✨</span><button type="button">حدّث الآن</button>';
      bar.querySelector('button').addEventListener('click', function () { location.reload(); });
      document.body.appendChild(bar);
      setTimeout(function () { bar.remove(); }, 20000);
    });
  }
})();
